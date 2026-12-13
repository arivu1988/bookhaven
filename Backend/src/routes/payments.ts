import { Router } from 'express';
import crypto from 'node:crypto';
import express from 'express';
import type { Request, Response } from 'express';
import { z } from 'zod';
import { env } from '../config/env';
import { pool, type RowDataPacket } from '../db/pool';
import { asyncHandler } from '../lib/async-handler';
import { HttpError } from '../lib/errors';
import { authenticate } from '../middleware/authenticate';
import { validateBody } from '../middleware/validate';

const router = Router();
router.use(authenticate);
const paymentOrderSchema = z.object({ orderId: z.number().int().positive() });

router.post('/razorpay/order', validateBody(paymentOrderSchema), asyncHandler(async (req, res) => {
  if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) {
    throw new HttpError(503, 'Online payments are not configured', 'PAYMENTS_UNAVAILABLE');
  }
  const { orderId } = req.body as z.infer<typeof paymentOrderSchema>;
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [orders] = await connection.execute<(RowDataPacket & {
      id: string;
      order_number: string;
      status: string;
      total_paise: string;
      reservation_expires_at: Date | null;
    })[]>(
      'SELECT id, order_number, status, total_paise, reservation_expires_at FROM orders WHERE id = ? AND user_id = ? FOR UPDATE',
      [orderId, req.user!.id]
    );
    const order = orders[0];
    if (!order) throw new HttpError(404, 'Order not found', 'NOT_FOUND');
    if (order.status !== 'pending_payment') {
      throw new HttpError(409, 'Order is not awaiting online payment', 'ORDER_NOT_PAYABLE');
    }
    if (!order.reservation_expires_at || order.reservation_expires_at.getTime() <= Date.now()) {
      throw new HttpError(409, 'The payment window for this order has expired', 'ORDER_EXPIRED');
    }

    const [payments] = await connection.execute<(RowDataPacket & {
      id: string;
      provider_order_id: string | null;
      status: string;
      amount_paise: string;
    })[]>(
      "SELECT id, provider_order_id, status, amount_paise FROM payments WHERE order_id = ? AND provider = 'razorpay' FOR UPDATE",
      [orderId]
    );
    const payment = payments[0];
    if (!payment || Number(payment.amount_paise) !== Number(order.total_paise)) {
      throw new HttpError(409, 'Payment record does not match order total', 'PAYMENT_MISMATCH');
    }
    if (payment.status !== 'created' && payment.status !== 'pending') {
      throw new HttpError(409, 'This payment cannot be retried', 'PAYMENT_NOT_RETRYABLE');
    }

    let providerOrderId = payment.provider_order_id;
    if (!providerOrderId) {
      const amount = Number(order.total_paise);
      if (!Number.isSafeInteger(amount) || amount < 1) {
        throw new HttpError(400, 'Order total cannot be charged', 'INVALID_TOTAL');
      }
      const credentials = Buffer.from(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`).toString('base64');
      let providerResponse: Awaited<ReturnType<typeof fetch>>;
      try {
        providerResponse = await fetch('https://api.razorpay.com/v1/orders', {
          method: 'POST',
          headers: {
            authorization: `Basic ${credentials}`,
            'content-type': 'application/json'
          },
          body: JSON.stringify({
            amount,
            currency: 'INR',
            receipt: order.order_number,
            notes: { bookhavenOrderId: String(order.id) }
          }),
          signal: AbortSignal.timeout(10000)
        });
      } catch {
        throw new HttpError(502, 'Payment provider could not be reached', 'PAYMENT_PROVIDER_ERROR');
      }
      if (!providerResponse.ok) {
        console.error('Razorpay order creation failed with HTTP status:', providerResponse.status);
        throw new HttpError(502, 'Payment provider could not start this payment', 'PAYMENT_PROVIDER_ERROR');
      }
      const providerOrder = await providerResponse.json() as { id?: string; amount?: number; currency?: string };
      if (!providerOrder.id || providerOrder.amount !== amount || providerOrder.currency !== 'INR') {
        throw new HttpError(502, 'Payment provider returned an invalid order', 'PAYMENT_PROVIDER_ERROR');
      }
      providerOrderId = providerOrder.id;
      await connection.execute(
        "UPDATE payments SET provider_order_id = ?, status = 'pending' WHERE id = ?",
        [providerOrderId, payment.id]
      );
    }

    await connection.commit();
    res.json({
      keyId: env.RAZORPAY_KEY_ID,
      providerOrderId,
      amountPaise: Number(order.total_paise),
      currency: 'INR'
    });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}));

export const razorpayWebhookHandler = asyncHandler(async (req: Request, res: Response) => {
  if (!env.RAZORPAY_WEBHOOK_SECRET) {
    throw new HttpError(503, 'Payment webhook is not configured', 'PAYMENTS_UNAVAILABLE');
  }
  if (!Buffer.isBuffer(req.body)) {
    throw new HttpError(400, 'Expected raw webhook body', 'INVALID_WEBHOOK');
  }
  const signature = req.header('x-razorpay-signature');
  if (!signature) throw new HttpError(400, 'Missing webhook signature', 'INVALID_WEBHOOK');
  const expected = crypto.createHmac('sha256', env.RAZORPAY_WEBHOOK_SECRET).update(req.body).digest();
  let actual: Buffer;
  try {
    actual = Buffer.from(signature, 'hex');
  } catch {
    throw new HttpError(400, 'Invalid webhook signature', 'INVALID_WEBHOOK');
  }
  if (actual.length !== expected.length || !crypto.timingSafeEqual(actual, expected)) {
    throw new HttpError(400, 'Invalid webhook signature', 'INVALID_WEBHOOK');
  }

  let event: {
    event?: string;
    payload?: { payment?: { entity?: {
      id?: string;
      order_id?: string;
      amount?: number;
      currency?: string;
      status?: string;
    } } };
  };
  try {
    event = JSON.parse(req.body.toString('utf8'));
  } catch {
    throw new HttpError(400, 'Invalid webhook JSON', 'INVALID_WEBHOOK');
  }
  const providerPayment = event.payload?.payment?.entity;
  if (!providerPayment?.order_id || !providerPayment.id) {
    res.json({ received: true });
    return;
  }
  if (!['payment.captured', 'payment.failed'].includes(event.event ?? '')) {
    res.json({ received: true });
    return;
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [references] = await connection.execute<(RowDataPacket & { id: string; order_id: string })[]>(
      `SELECT id, order_id FROM payments
       WHERE provider = 'razorpay' AND provider_order_id = ? LIMIT 1`,
      [providerPayment.order_id]
    );
    const paymentReference = references[0];
    if (!paymentReference) {
      await connection.commit();
      res.json({ received: true });
      return;
    }
    const [orders] = await connection.execute<(RowDataPacket & { status: string })[]>(
      'SELECT status FROM orders WHERE id = ? FOR UPDATE',
      [paymentReference.order_id]
    );
    const orderStatus = orders[0]?.status;
    if (!orderStatus) throw new HttpError(404, 'Order for payment was not found', 'ORDER_NOT_FOUND');
    const [payments] = await connection.execute<(RowDataPacket & {
      id: string;
      order_id: string;
      status: string;
      amount_paise: string;
      currency: string;
    })[]>(
      'SELECT id, order_id, status, amount_paise, currency FROM payments WHERE id = ? FOR UPDATE',
      [paymentReference.id]
    );
    const payment = payments[0];
    if (!payment) throw new HttpError(404, 'Payment record was not found', 'PAYMENT_NOT_FOUND');

    if (event.event === 'payment.captured') {
      if (
        Number(providerPayment.amount) !== Number(payment.amount_paise) ||
        providerPayment.currency !== payment.currency
      ) {
        throw new HttpError(400, 'Payment amount or currency does not match', 'PAYMENT_MISMATCH');
      }
      if (payment.status !== 'succeeded') {
        if (orderStatus === 'pending_payment') {
          const [items] = await connection.execute<(RowDataPacket & { book_id: string; quantity: number })[]>(
            'SELECT book_id, quantity FROM order_items WHERE order_id = ? AND book_id IS NOT NULL FOR UPDATE',
            [payment.order_id]
          );
          for (const item of items) {
            const [stock] = await connection.execute<(RowDataPacket & { quantity_reserved: number })[]>(
              'SELECT quantity_reserved FROM inventory WHERE book_id = ? FOR UPDATE',
              [item.book_id]
            );
            if (!stock[0] || Number(stock[0].quantity_reserved) < item.quantity) {
              throw new HttpError(409, 'Reserved inventory is no longer available', 'INVENTORY_MISMATCH');
            }
            await connection.execute(
              `UPDATE inventory SET quantity_on_hand = quantity_on_hand - ?,
                quantity_reserved = quantity_reserved - ? WHERE book_id = ?`,
              [item.quantity, item.quantity, item.book_id]
            );
          }
        }
        await connection.execute(
          "UPDATE payments SET status = 'succeeded', provider_payment_id = ?, paid_at = CURRENT_TIMESTAMP(3) WHERE id = ?",
          [providerPayment.id, payment.id]
        );
        if (orderStatus === 'pending_payment') {
          await connection.execute(
            "UPDATE orders SET status = 'confirmed', reservation_expires_at = NULL WHERE id = ?",
            [payment.order_id]
          );
          await connection.execute(
            `INSERT INTO order_status_history (order_id, from_status, to_status, note)
             VALUES (?, 'pending_payment', 'confirmed', 'Payment captured')`,
            [payment.order_id]
          );
        } else {
          await connection.execute(
            `INSERT INTO order_status_history (order_id, from_status, to_status, note)
             VALUES (?, ?, ?, 'Payment captured after order left pending-payment; refund review required')`,
            [payment.order_id, orderStatus, orderStatus]
          );
        }
      }
    } else if (payment.status !== 'succeeded' && payment.status !== 'failed') {
      const [items] = await connection.execute<(RowDataPacket & { book_id: string; quantity: number })[]>(
        'SELECT book_id, quantity FROM order_items WHERE order_id = ? AND book_id IS NOT NULL FOR UPDATE',
        [payment.order_id]
      );
      for (const item of items) {
        const [stock] = await connection.execute<(RowDataPacket & { quantity_reserved: number })[]>(
          'SELECT quantity_reserved FROM inventory WHERE book_id = ? FOR UPDATE',
          [item.book_id]
        );
        if (!stock[0] || Number(stock[0].quantity_reserved) < item.quantity) {
          throw new HttpError(409, 'Inventory reservation mismatch for failed payment', 'INVENTORY_MISMATCH');
        }
        await connection.execute(
          'UPDATE inventory SET quantity_reserved = quantity_reserved - ? WHERE book_id = ?',
          [item.quantity, item.book_id]
        );
      }
      await connection.execute("UPDATE payments SET status = 'failed' WHERE id = ?", [payment.id]);
      if (orderStatus === 'pending_payment') {
        await connection.execute(
          "UPDATE orders SET status = 'cancelled', reservation_expires_at = NULL WHERE id = ?",
          [payment.order_id]
        );
        await connection.execute(
          `INSERT INTO order_status_history (order_id, from_status, to_status, note)
           VALUES (?, 'pending_payment', 'cancelled', 'Payment failed')`,
          [payment.order_id]
        );
        const [redemptions] = await connection.execute<(RowDataPacket & { coupon_id: string })[]>(
          'SELECT coupon_id FROM coupon_redemptions WHERE order_id = ? FOR UPDATE',
          [payment.order_id]
        );
        if (redemptions[0]) {
          await connection.execute('DELETE FROM coupon_redemptions WHERE order_id = ?', [payment.order_id]);
          await connection.execute(
            'UPDATE coupons SET used_count = GREATEST(used_count - 1, 0) WHERE id = ?',
            [redemptions[0].coupon_id]
          );
        }
      }
    }
    await connection.commit();
    res.json({ received: true });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
});

export const webhookBodyParser = express.raw({ type: 'application/json', limit: '1mb' });

export default router;
