import { Router } from 'express';
import { z } from 'zod';
import { pool, type ResultSetHeader, type RowDataPacket } from '../db/pool';
import { asyncHandler } from '../lib/async-handler';
import { HttpError } from '../lib/errors';
import { authenticate } from '../middleware/authenticate';
import { validateBody } from '../middleware/validate';

const router = Router();

router.get('/books/:bookId/reviews', asyncHandler(async (req, res) => {
  const bookId = Number(req.params.bookId);
  if (!Number.isSafeInteger(bookId) || bookId < 1) throw new HttpError(400, 'Invalid book ID', 'VALIDATION_ERROR');
  const [bookRows] = await pool.execute<RowDataPacket[]>(
    "SELECT id FROM books WHERE id = ? AND status = 'active'",
    [bookId]
  );
  if (!bookRows[0]) throw new HttpError(404, 'Book not found', 'NOT_FOUND');
  const [summary] = await pool.execute<(RowDataPacket & { averageRating: number | null; reviewCount: number })[]>(
    `SELECT ROUND(AVG(rating), 1) AS "averageRating", COUNT(*) AS "reviewCount"
     FROM reviews WHERE book_id = ? AND status = 'approved'`,
    [bookId]
  );
  const [reviews] = await pool.execute<RowDataPacket[]>(
    `SELECT r.id, r.rating, r.title, r.body, r.created_at AS "createdAt",
      u.full_name AS "reviewerName"
     FROM reviews r JOIN users u ON u.id = r.user_id
     WHERE r.book_id = ? AND r.status = 'approved'
     ORDER BY r.created_at DESC LIMIT 100`,
    [bookId]
  );
  res.json({ summary: summary[0], items: reviews });
}));

router.post('/books/:bookId/reviews', authenticate, validateBody(z.object({
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().max(200).optional(),
  body: z.string().trim().max(5000).optional()
})), asyncHandler(async (req, res) => {
  const bookId = Number(req.params.bookId);
  if (!Number.isSafeInteger(bookId) || bookId < 1) throw new HttpError(400, 'Invalid book ID', 'VALIDATION_ERROR');
  const input = req.body as { rating: number; title?: string; body?: string };
  try {
    const [books] = await pool.execute<RowDataPacket[]>(
      "SELECT id FROM books WHERE id = ? AND status = 'active'",
      [bookId]
    );
    if (!books[0]) throw new HttpError(404, 'Book not found', 'NOT_FOUND');
    const [result] = await pool.execute<ResultSetHeader>(
      `INSERT INTO reviews (user_id, book_id, rating, title, body)
       VALUES (?, ?, ?, ?, ?) RETURNING id`,
      [req.user!.id, bookId, input.rating, input.title ?? null, input.body ?? null]
    );
    res.status(201).json({
      id: Number(result.insertId),
      status: 'pending',
      message: 'Review submitted! It will appear once approved by moderators.'
    });
  } catch (error: any) {
    if ((error as { code?: string }).code === '23505' || (error as { code?: string }).code === 'ER_DUP_ENTRY') {
      throw new HttpError(409, 'You have already reviewed this book', 'REVIEW_EXISTS');
    }
    throw error;
  }
}));

export default router;
