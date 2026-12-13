import { pool, type RowDataPacket } from '../db/pool';
import { HttpError } from '../lib/errors';

export async function expirePendingOrders(): Promise<number> {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [orders] = await connection.execute<(RowDataPacket & { id: string })[]>(
      `SELECT id FROM orders
       WHERE status = 'pending_payment'
         AND reservation_expires_at <= CURRENT_TIMESTAMP(3)
       ORDER BY reservation_expires_at
       LIMIT 50 FOR UPDATE SKIP LOCKED`
    );

    for (const order of orders) {
      const [items] = await connection.execute<(RowDataPacket & { book_id: string; quantity: number })[]>(
        'SELECT book_id, quantity FROM order_items WHERE order_id = ? AND book_id IS NOT NULL FOR UPDATE',
        [order.id]
      );
      for (const item of items) {
        const [inventory] = await connection.execute<(RowDataPacket & { quantity_reserved: number })[]>(
          'SELECT quantity_reserved FROM inventory WHERE book_id = ? FOR UPDATE',
          [item.book_id]
        );
        if (!inventory[0] || Number(inventory[0].quantity_reserved) < item.quantity) {
          throw new HttpError(409, `Inventory reservation mismatch for expired order ${order.id}`, 'INVENTORY_MISMATCH');
        }
        await connection.execute(
          'UPDATE inventory SET quantity_reserved = quantity_reserved - ? WHERE book_id = ?',
          [item.quantity, item.book_id]
        );
      }

      await connection.execute(
        `UPDATE payments SET status = 'failed'
         WHERE order_id = ? AND provider = 'razorpay' AND status IN ('created', 'pending')`,
        [order.id]
      );
      await connection.execute(
        "UPDATE orders SET status = 'cancelled', reservation_expires_at = NULL WHERE id = ?",
        [order.id]
      );
      await connection.execute(
        `INSERT INTO order_status_history (order_id, from_status, to_status, note)
         VALUES (?, 'pending_payment', 'cancelled', 'Payment reservation expired')`,
        [order.id]
      );
      const [redemptions] = await connection.execute<(RowDataPacket & { coupon_id: string })[]>(
        'SELECT coupon_id FROM coupon_redemptions WHERE order_id = ? FOR UPDATE',
        [order.id]
      );
      if (redemptions[0]) {
        await connection.execute('DELETE FROM coupon_redemptions WHERE order_id = ?', [order.id]);
        await connection.execute(
          'UPDATE coupons SET used_count = GREATEST(used_count - 1, 0) WHERE id = ?',
          [redemptions[0].coupon_id]
        );
      }
    }

    await connection.commit();
    return orders.length;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}
