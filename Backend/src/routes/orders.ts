import { Router } from 'express';
import crypto from 'node:crypto';
import { z } from 'zod';
import { env } from '../config/env';
import { pool, type ResultSetHeader, type RowDataPacket } from '../db/pool';
import { asyncHandler } from '../lib/async-handler';
import { HttpError } from '../lib/errors';
import { calculateDiscount, calculateShippingFee } from '../lib/pricing';
import { authenticate } from '../middleware/authenticate';
import { validateBody } from '../middleware/validate';
import { getOrCreateActiveCart } from '../services/cart';

const router = Router();
router.use(authenticate);

const checkoutSchema = z.object({
  addressId: z.number().int().positive(),
  paymentMethod: z.enum(['razorpay', 'cod']),
  couponCode: z.string().trim().min(1).max(40).optional()
});

interface CheckoutItem extends RowDataPacket {
  id: string;
  title: string;
  isbn13: string | null;
  price_paise: string;
  quantity: number;
  quantity_on_hand: number;
  quantity_reserved: number;
}

router.post('/', validateBody(checkoutSchema), asyncHandler(async (req, res) => {
  const input = req.body as z.infer<typeof checkoutSchema>;
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const cartId = await getOrCreateActiveCart(connection, req.user!.id);
    const [addresses] = await connection.execute<(RowDataPacket & Record<string, unknown>)[]>(
      'SELECT * FROM addresses WHERE id = ? AND user_id = ? FOR UPDATE',
      [input.addressId, req.user!.id]
    );
    const address = addresses[0];
    if (!address) throw new HttpError(404, 'Delivery address not found', 'ADDRESS_NOT_FOUND');

    const [items] = await connection.execute<CheckoutItem[]>(
      `SELECT b.id, b.title, b.isbn13, b.price_paise, ci.quantity,
        i.quantity_on_hand, i.quantity_reserved
       FROM cart_items ci
       JOIN books b ON b.id = ci.book_id AND b.status = 'active'
       JOIN inventory i ON i.book_id = b.id
       WHERE ci.cart_id = ? ORDER BY b.id FOR UPDATE`,
      [cartId]
    );
    if (items.length === 0) throw new HttpError(400, 'Your cart is empty', 'EMPTY_CART');

    let subtotal = 0;
    for (const item of items) {
      if (item.quantity_on_hand - item.quantity_reserved < item.quantity) {
        throw new HttpError(409, `Insufficient stock for "${item.title}"`, 'OUT_OF_STOCK');
      }
      const lineTotal = Number(item.price_paise) * Number(item.quantity);
      if (!Number.isSafeInteger(lineTotal) || !Number.isSafeInteger(subtotal + lineTotal)) {
        throw new HttpError(400, 'Order total exceeds supported amount', 'INVALID_TOTAL');
      }
      subtotal += lineTotal;
    }

    let couponId: number | null = null;
    let discount = 0;
    if (input.couponCode) {
      const [coupons] = await connection.execute<(RowDataPacket & {
        id: string;
        discount_type: 'fixed' | 'percent';
        discount_value: string;
        minimum_order_paise: string;
        maximum_discount_paise: string | null;
        usage_limit: number | null;
        used_count: number;
        starts_at: Date | null;
        ends_at: Date | null;
        is_active: boolean | number;
      })[]>(
        'SELECT * FROM coupons WHERE code = ? FOR UPDATE',
        [input.couponCode.toUpperCase()]
      );
      const coupon = coupons[0];
      const now = Date.now();
      if (
        !coupon || !coupon.is_active ||
        (coupon.starts_at && coupon.starts_at.getTime() > now) ||
        (coupon.ends_at && coupon.ends_at.getTime() < now) ||
        (coupon.usage_limit !== null && coupon.used_count >= coupon.usage_limit) ||
        subtotal < Number(coupon.minimum_order_paise)
      ) {
        throw new HttpError(400, 'Coupon is invalid or cannot be applied', 'INVALID_COUPON');
      }
      couponId = Number(coupon.id);
      discount = calculateDiscount(
        subtotal,
        coupon.discount_type,
        Number(coupon.discount_value),
        coupon.maximum_discount_paise === null ? null : Number(coupon.maximum_discount_paise)
      );
    }

    const totalWeightGrams = items.reduce((sum, item) => sum + (300 * item.quantity), 0);
    const shippingResult = calculateShippingFee({
      subtotalPaise: subtotal,
      totalWeightGrams,
      state: address.state as string,
      postalCode: address.postal_code as string
    });
    const shipping = shippingResult.feePaise;
    const tax = 0;
    const total = subtotal + shipping + tax - discount;
    if (!Number.isSafeInteger(total)) throw new HttpError(400, 'Order total exceeds supported amount', 'INVALID_TOTAL');
    if (total > 0 && input.paymentMethod === 'razorpay' &&
      (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET || !env.RAZORPAY_WEBHOOK_SECRET)) {
      throw new HttpError(503, 'Online payments are not configured', 'PAYMENTS_UNAVAILABLE');
    }
    const orderNumber = `BH-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    const orderStatus = total === 0 || input.paymentMethod === 'cod' ? 'confirmed' : 'pending_payment';
    const [orderResult] = await connection.execute<ResultSetHeader>(
      `INSERT INTO orders (
        order_number, user_id, coupon_id, status, subtotal_paise, shipping_paise,
        discount_paise, tax_paise, total_paise, shipping_recipient_name,
        shipping_phone, shipping_address_line1, shipping_address_line2,
        shipping_locality, shipping_city, shipping_state, shipping_postal_code,
        shipping_country_code, placed_at, reservation_expires_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP(3),
        CASE WHEN ? = 'pending_payment' THEN DATE_ADD(CURRENT_TIMESTAMP(3), INTERVAL 20 MINUTE) ELSE NULL END)
      RETURNING id`,
      [
        orderNumber, req.user!.id, couponId, orderStatus, subtotal, shipping, discount, tax, total,
        address.recipient_name, address.phone, address.address_line1, address.address_line2,
        address.locality, address.city, address.state, address.postal_code,
        address.country_code, orderStatus
      ]
    );
    const orderId = Number(orderResult.insertId);

    for (const item of items) {
      await connection.execute(
        'UPDATE inventory SET quantity_reserved = quantity_reserved + ? WHERE book_id = ?',
        [item.quantity, item.id]
      );
      await connection.execute(
        `INSERT INTO order_items
         (order_id, book_id, title_snapshot, isbn13_snapshot, unit_price_paise, quantity, line_total_paise)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          orderId, item.id, item.title, item.isbn13, Number(item.price_paise),
          item.quantity, Number(item.price_paise) * Number(item.quantity)
        ]
      );
    }

    const paymentProvider = total === 0 ? 'manual' : input.paymentMethod;
    const paymentStatus = total === 0 ? 'succeeded' : input.paymentMethod === 'cod' ? 'pending' : 'created';
    await connection.execute(
      `INSERT INTO payments (order_id, provider, status, amount_paise, currency, paid_at)
       VALUES (?, ?, ?, ?, 'INR', ${total === 0 ? 'CURRENT_TIMESTAMP(3)' : 'NULL'})`,
      [orderId, paymentProvider, paymentStatus, total]
    );
    if (total === 0) {
      for (const item of items) {
        await connection.execute(
          `UPDATE inventory SET quantity_on_hand = quantity_on_hand - ?,
            quantity_reserved = quantity_reserved - ? WHERE book_id = ?`,
          [item.quantity, item.quantity, item.id]
        );
      }
    }
    await connection.execute(
      'INSERT INTO order_status_history (order_id, from_status, to_status, changed_by_user_id) VALUES (?, NULL, ?, ?)',
      [orderId, orderStatus, req.user!.id]
    );
    if (couponId !== null) {
      await connection.execute(
        'INSERT INTO coupon_redemptions (coupon_id, order_id, user_id, discount_paise) VALUES (?, ?, ?, ?)',
        [couponId, orderId, req.user!.id, discount]
      );
      await connection.execute('UPDATE coupons SET used_count = used_count + 1 WHERE id = ?', [couponId]);
    }
    await connection.execute("UPDATE carts SET status = 'converted' WHERE id = ?", [cartId]);
    await connection.commit();
    res.status(201).json({
      message: `Order confirmed! ${orderNumber}`,
      order: { id: orderId, orderNumber, status: orderStatus, currency: 'INR', subtotalPaise: subtotal, shippingPaise: shipping, discountPaise: discount, taxPaise: tax, totalPaise: total },
      payment: { provider: paymentProvider, status: paymentStatus }
    });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}));

router.get('/', asyncHandler(async (req, res) => {
  const [orders] = await pool.execute<RowDataPacket[]>(
    `SELECT id, order_number AS "orderNumber", status, currency, total_paise AS "totalPaise",
      placed_at AS "placedAt", created_at AS "createdAt"
     FROM orders WHERE user_id = ? ORDER BY created_at DESC LIMIT 100`,
    [req.user!.id]
  );
  res.json({ items: orders });
}));

router.get('/:id', asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) throw new HttpError(400, 'Invalid order ID', 'VALIDATION_ERROR');
  const [orders] = await pool.execute<RowDataPacket[]>(
    `SELECT id, order_number AS "orderNumber", status, currency, subtotal_paise AS "subtotalPaise",
      shipping_paise AS "shippingPaise", discount_paise AS "discountPaise", tax_paise AS "taxPaise",
      total_paise AS "totalPaise", shipping_recipient_name AS "recipientName",
      shipping_phone AS phone, shipping_address_line1 AS "addressLine1",
      shipping_address_line2 AS "addressLine2", shipping_locality AS locality,
      shipping_city AS city, shipping_state AS state, shipping_postal_code AS "postalCode",
      shipping_country_code AS "countryCode", placed_at AS "placedAt", created_at AS "createdAt"
     FROM orders WHERE id = ? AND user_id = ? LIMIT 1`,
    [id, req.user!.id]
  );
  const order = orders[0];
  if (!order) throw new HttpError(404, 'Order not found', 'NOT_FOUND');
  const [items] = await pool.execute<RowDataPacket[]>(
    `SELECT title_snapshot AS title, isbn13_snapshot AS isbn13,
      unit_price_paise AS "unitPricePaise", quantity, line_total_paise AS "lineTotalPaise"
     FROM order_items WHERE order_id = ? ORDER BY id`,
    [id]
  );
  const [shipments] = await pool.execute<RowDataPacket[]>(
    `SELECT carrier, tracking_number AS "trackingNumber", tracking_url AS "trackingUrl",
      status, shipped_at AS "shippedAt", delivered_at AS "deliveredAt"
     FROM shipments WHERE order_id = ? ORDER BY id DESC`,
    [id]
  );
  res.json({ ...order, items, shipments });
}));

router.post('/:id/cancel', asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) throw new HttpError(400, 'Invalid order ID', 'VALIDATION_ERROR');
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [orders] = await connection.execute<(RowDataPacket & { status: string })[]>(
      'SELECT id, status FROM orders WHERE id = ? AND user_id = ? FOR UPDATE',
      [id, req.user!.id]
    );
    const order = orders[0];
    if (!order) throw new HttpError(404, 'Order not found', 'NOT_FOUND');
    if (!['pending_payment', 'confirmed'].includes(order.status)) {
      throw new HttpError(409, 'This order can no longer be cancelled online', 'ORDER_NOT_CANCELLABLE');
    }
    await connection.execute(
      "UPDATE orders SET status = 'cancelled', reservation_expires_at = NULL WHERE id = ?",
      [id]
    );
    await connection.commit();
    res.json({ id, status: 'cancelled', message: 'Order cancelled successfully.' });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}));

export default router;
