import { Router } from 'express';
import { z } from 'zod';
import { pool, type ResultSetHeader, type RowDataPacket } from '../db/pool';
import { asyncHandler } from '../lib/async-handler';
import { HttpError } from '../lib/errors';
import { authenticate } from '../middleware/authenticate';
import { validateBody } from '../middleware/validate';
import { getOrCreateActiveCart } from '../services/cart';

const router = Router();
router.use(authenticate);

const itemSchema = z.object({
  bookId: z.number().int().positive(),
  quantity: z.number().int().min(1).max(50)
});
const quantitySchema = z.object({ quantity: z.number().int().min(1).max(50) });

router.get('/', asyncHandler(async (req, res) => {
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT ci.book_id AS "bookId", ci.quantity, b.title, b.slug, b.cover_image_url AS "coverImageUrl",
      b.price_paise AS "pricePaise", b.mrp_paise AS "mrpPaise",
      COALESCE(i.quantity_on_hand - i.quantity_reserved, 0) AS "availableQuantity"
     FROM carts c JOIN cart_items ci ON ci.cart_id = c.id
     JOIN books b ON b.id = ci.book_id
     LEFT JOIN inventory i ON i.book_id = b.id
     WHERE c.user_id = ? AND c.status = 'active' ORDER BY ci.added_at`,
    [req.user!.id]
  );
  res.json({
    items: rows,
    subtotalPaise: rows.reduce((total, row) => total + Number(row.pricePaise) * Number(row.quantity), 0)
  });
}));

router.post('/items', validateBody(itemSchema), asyncHandler(async (req, res) => {
  const { bookId, quantity } = req.body as z.infer<typeof itemSchema>;
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const cartId = await getOrCreateActiveCart(connection, req.user!.id);
    const [books] = await connection.execute<(RowDataPacket & { id: string; available: number; inCart: number | null })[]>(
      `SELECT b.id, i.quantity_on_hand - i.quantity_reserved AS available, ci.quantity AS "inCart"
       FROM books b JOIN inventory i ON i.book_id = b.id
       LEFT JOIN cart_items ci ON ci.book_id = b.id AND ci.cart_id = ?
       WHERE b.id = ? AND b.status = 'active'
       FOR UPDATE`,
      [cartId, bookId]
    );
    if (!books[0] || Number(books[0].available) < Number(books[0].inCart ?? 0) + quantity) {
      throw new HttpError(409, 'Book is unavailable or stock is insufficient', 'OUT_OF_STOCK');
    }
    await connection.execute(
      `INSERT INTO cart_items (cart_id, book_id, quantity) VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE quantity = LEAST(cart_items.quantity + VALUES(quantity), 50)`,
      [cartId, bookId, quantity]
    );
    await connection.commit();
    res.status(200).json({ message: 'Cart updated' });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}));

router.patch('/items/:bookId', validateBody(quantitySchema), asyncHandler(async (req, res) => {
  const bookId = Number(req.params.bookId);
  const { quantity } = req.body as z.infer<typeof quantitySchema>;
  if (!Number.isSafeInteger(bookId) || bookId < 1) throw new HttpError(400, 'Invalid book ID', 'VALIDATION_ERROR');
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const cartId = await getOrCreateActiveCart(connection, req.user!.id);
    const [stock] = await connection.execute<(RowDataPacket & { available: number })[]>(
      `SELECT i.quantity_on_hand - i.quantity_reserved AS available
       FROM inventory i JOIN books b ON b.id = i.book_id
       WHERE i.book_id = ? AND b.status = 'active' FOR UPDATE`,
      [bookId]
    );
    if (!stock[0] || Number(stock[0].available) < quantity) {
      throw new HttpError(409, 'Book is unavailable or stock is insufficient', 'OUT_OF_STOCK');
    }
    const [result] = await connection.execute<ResultSetHeader>(
      'UPDATE cart_items SET quantity = ? WHERE cart_id = ? AND book_id = ?',
      [quantity, cartId, bookId]
    );
    if (!result.affectedRows) throw new HttpError(404, 'Cart item not found', 'NOT_FOUND');
    await connection.commit();
    res.json({ message: 'Cart item updated' });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}));

router.delete('/items/:bookId', asyncHandler(async (req, res) => {
  const bookId = Number(req.params.bookId);
  if (!Number.isSafeInteger(bookId) || bookId < 1) throw new HttpError(400, 'Invalid book ID', 'VALIDATION_ERROR');
  await pool.execute(
    `DELETE ci FROM cart_items ci
     JOIN carts c ON c.id = ci.cart_id
     WHERE c.user_id = ? AND c.status = 'active' AND ci.book_id = ?`,
    [req.user!.id, bookId]
  );
  res.json({ bookId, message: 'Item removed from shopping bag.' });
}));

export default router;
