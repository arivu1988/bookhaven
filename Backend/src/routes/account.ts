import { Router } from 'express';
import { z } from 'zod';
import { pool, type ResultSetHeader, type RowDataPacket } from '../db/pool';
import { asyncHandler } from '../lib/async-handler';
import { HttpError } from '../lib/errors';
import { authenticate } from '../middleware/authenticate';
import { validateBody } from '../middleware/validate';

const router = Router();
router.use(authenticate);

const addressSchema = z.object({
  recipientName: z.string().trim().min(2).max(160),
  phone: z.string().trim().min(7).max(20),
  addressLine1: z.string().trim().min(3).max(255),
  addressLine2: z.string().trim().max(255).optional().nullable(),
  locality: z.string().trim().max(160).optional().nullable(),
  city: z.string().trim().min(1).max(120),
  state: z.string().trim().min(1).max(120),
  postalCode: z.string().trim().min(4).max(12),
  countryCode: z.string().trim().length(2).default('IN'),
  isDefault: z.boolean().default(false)
});

router.get('/addresses', asyncHandler(async (req, res) => {
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT id, recipient_name AS "recipientName", phone, address_line1 AS "addressLine1",
      address_line2 AS "addressLine2", locality, city, state, postal_code AS "postalCode",
      country_code AS "countryCode", is_default AS "isDefault"
     FROM addresses WHERE user_id = ? ORDER BY is_default DESC, id DESC`,
    [req.user!.id]
  );
  res.json({ items: rows });
}));

router.post('/addresses', validateBody(addressSchema), asyncHandler(async (req, res) => {
  const input = req.body as z.infer<typeof addressSchema>;
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    await connection.execute('SELECT id FROM users WHERE id = ? FOR UPDATE', [req.user!.id]);
    const [existing] = await connection.execute<(RowDataPacket & { total: number })[]>(
      'SELECT COUNT(*) AS total FROM addresses WHERE user_id = ?',
      [req.user!.id]
    );
    const isDefault = input.isDefault || Number(existing[0]?.total ?? 0) === 0;
    if (isDefault) {
      await connection.execute('UPDATE addresses SET is_default = FALSE WHERE user_id = ?', [req.user!.id]);
    }
    const [result] = await connection.execute<ResultSetHeader>(
      `INSERT INTO addresses
       (user_id, recipient_name, phone, address_line1, address_line2, locality,
        city, state, postal_code, country_code, is_default)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id`,
      [
        req.user!.id, input.recipientName, input.phone, input.addressLine1,
        input.addressLine2 ?? null, input.locality ?? null, input.city, input.state,
        input.postalCode, input.countryCode.toUpperCase(), isDefault
      ]
    );
    await connection.commit();
    res.status(201).json({ id: Number(result.insertId), ...input, isDefault, message: 'New delivery address saved!' });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}));

router.patch('/addresses/:id', validateBody(addressSchema.partial()), asyncHandler(async (req, res) => {
  const addressId = Number(req.params.id);
  if (!Number.isSafeInteger(addressId) || addressId < 1) throw new HttpError(400, 'Invalid address ID', 'VALIDATION_ERROR');
  const input = req.body as Partial<z.infer<typeof addressSchema>>;
  const columns: Record<string, string> = {
    recipientName: 'recipient_name', phone: 'phone', addressLine1: 'address_line1',
    addressLine2: 'address_line2', locality: 'locality', city: 'city', state: 'state',
    postalCode: 'postal_code', countryCode: 'country_code', isDefault: 'is_default'
  };
  const updates = Object.entries(columns).filter(([key]) => Object.prototype.hasOwnProperty.call(input, key));
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    await connection.execute('SELECT id FROM users WHERE id = ? FOR UPDATE', [req.user!.id]);
    const [addresses] = await connection.execute<RowDataPacket[]>(
      'SELECT id FROM addresses WHERE id = ? AND user_id = ? FOR UPDATE',
      [addressId, req.user!.id]
    );
    if (!addresses[0]) throw new HttpError(404, 'Address not found', 'NOT_FOUND');
    if (input.isDefault === true) {
      await connection.execute('UPDATE addresses SET is_default = FALSE WHERE user_id = ?', [req.user!.id]);
    }
    if (updates.length) {
      await connection.execute(
        `UPDATE addresses SET ${updates.map(([, column]) => `${column} = ?`).join(', ')} WHERE id = ?`,
        [
          ...updates.map(([key]) => {
            const value = input[key as keyof typeof input];
            return key === 'countryCode' && typeof value === 'string' ? value.toUpperCase() : value ?? null;
          }),
          addressId
        ]
      );
    }
    await connection.commit();
    res.json({ id: addressId, message: 'Address updated' });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}));

router.post('/addresses/:id/default', asyncHandler(async (req, res) => {
  const addressId = Number(req.params.id);
  if (!Number.isSafeInteger(addressId) || addressId < 1) throw new HttpError(400, 'Invalid address ID', 'VALIDATION_ERROR');
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    await connection.execute('SELECT id FROM users WHERE id = ? FOR UPDATE', [req.user!.id]);
    const [addresses] = await connection.execute<RowDataPacket[]>(
      'SELECT id FROM addresses WHERE id = ? AND user_id = ? FOR UPDATE',
      [addressId, req.user!.id]
    );
    if (!addresses[0]) throw new HttpError(404, 'Address not found', 'NOT_FOUND');
    await connection.execute('UPDATE addresses SET is_default = FALSE WHERE user_id = ?', [req.user!.id]);
    await connection.execute('UPDATE addresses SET is_default = TRUE WHERE id = ?', [addressId]);
    await connection.commit();
    res.json({ id: addressId, isDefault: true, message: 'Default delivery address updated.' });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}));

router.delete('/addresses/:id', asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) throw new HttpError(400, 'Invalid address ID', 'VALIDATION_ERROR');
  const [result] = await pool.execute<ResultSetHeader>(
    'DELETE FROM addresses WHERE id = ? AND user_id = ?',
    [id, req.user!.id]
  );
  if (!result.affectedRows) throw new HttpError(404, 'Address not found', 'NOT_FOUND');
  res.json({ id, message: 'Delivery address removed.' });
}));

router.get('/wishlist', asyncHandler(async (req, res) => {
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT b.id, b.title, b.slug, b.cover_image_url AS "coverImageUrl",
      b.price_paise AS "pricePaise", b.mrp_paise AS "mrpPaise", w.created_at AS "addedAt"
     FROM wishlists w JOIN books b ON b.id = w.book_id
     WHERE w.user_id = ? AND b.status = 'active' ORDER BY w.created_at DESC`,
    [req.user!.id]
  );
  res.json({ items: rows });
}));

router.post('/wishlist/:bookId', asyncHandler(async (req, res) => {
  const bookId = Number(req.params.bookId);
  if (!Number.isSafeInteger(bookId) || bookId < 1) throw new HttpError(400, 'Invalid book ID', 'VALIDATION_ERROR');
  const [books] = await pool.execute<RowDataPacket[]>(
    "SELECT id FROM books WHERE id = ? AND status = 'active'",
    [bookId]
  );
  if (!books[0]) throw new HttpError(404, 'Book not found', 'NOT_FOUND');
  await pool.execute(
    'INSERT INTO wishlists (user_id, book_id) VALUES (?, ?) ON DUPLICATE KEY UPDATE book_id = VALUES(book_id)',
    [req.user!.id, bookId]
  );
  res.json({ bookId, message: 'Saved to your wishlist ♡' });
}));

router.delete('/wishlist/:bookId', asyncHandler(async (req, res) => {
  const bookId = Number(req.params.bookId);
  if (!Number.isSafeInteger(bookId) || bookId < 1) throw new HttpError(400, 'Invalid book ID', 'VALIDATION_ERROR');
  await pool.execute('DELETE FROM wishlists WHERE user_id = ? AND book_id = ?', [req.user!.id, bookId]);
  res.json({ bookId, message: 'Removed book from wishlist.' });
}));

export default router;
