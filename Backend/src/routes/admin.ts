import { readCover, uploadCover } from '../lib/book-covers';
import { Router } from 'express';
import { z } from 'zod';
import { parse as parseCsv } from 'csv-parse/sync';
import { pool, type ResultSetHeader, type RowDataPacket } from '../db/pool';
import { asyncHandler } from '../lib/async-handler';
import { HttpError } from '../lib/errors';
import { parsePositiveInt } from '../lib/validation';
import { heroSlideSchema, listHeroSlides, MAX_HERO_SLIDES } from '../lib/hero-slides';
import { authenticate, requireAdmin } from '../middleware/authenticate';
import { validateBody } from '../middleware/validate';

const slugPattern = /^[\p{L}\p{N}][\p{L}\p{N}\p{M}]*(?:-[\p{L}\p{N}][\p{L}\p{N}\p{M}]*)*$/u;
const router = Router();
router.use(authenticate, requireAdmin);
router.use((req, res, next) => {
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    next();
    return;
  }
  res.on('finish', () => {
    if (!req.user) return;
    pool.execute(
      'INSERT INTO audit_logs (actor_user_id, http_method, action_path, response_status) VALUES (?, ?, ?, ?)',
      [req.user.id, req.method, req.path.slice(0, 500), res.statusCode]
    ).catch((err) => {
      console.error('Failed to write audit log:', err);
    });
  });
  next();
});

const webUrl = z.string().url().max(1000).refine((value) => {
  try {
    const protocol = new URL(value).protocol;
    return protocol === 'http:' || protocol === 'https:';
  } catch {
    return false;
  }
}, 'URL must use HTTP or HTTPS');

router.get('/dashboard', asyncHandler(async (_req, res) => {
  const [metrics] = await pool.execute<(RowDataPacket & {
    totalOrders: string;
    pendingOrders: string;
    activeBooks: string;
    lowStockBooks: string;
    paidSalesPaise: string;
  })[]>(
    `SELECT
      (SELECT COUNT(*) FROM orders) AS "totalOrders",
      (SELECT COUNT(*) FROM orders WHERE status IN ('pending_payment', 'confirmed', 'processing')) AS "pendingOrders",
      (SELECT COUNT(*) FROM books WHERE status = 'active') AS "activeBooks",
      (SELECT COUNT(*) FROM inventory i JOIN books b ON b.id = i.book_id
        WHERE b.status = 'active' AND i.quantity_on_hand - i.quantity_reserved <= 5) AS "lowStockBooks",
      (SELECT COALESCE(SUM(amount_paise), 0) FROM payments WHERE status = 'succeeded') AS "paidSalesPaise"`
  );
  res.json(metrics[0]);
}));

router.get('/cms', asyncHandler(async (_req, res) => {
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT store_address AS address, whatsapp, support_hours AS "supportHours",
      free_shipping_threshold_paise AS "freeShipThresholdPaise", updated_at AS "updatedAt"
     FROM storefront_settings WHERE id = 1`
  );
  res.json(rows[0] ?? { address: '', whatsapp: '', supportHours: '', freeShipThresholdPaise: 200000 });
}));
router.put('/cms', validateBody(z.object({
  address: z.string().trim().max(2000),
  whatsapp: z.string().trim().max(40),
  supportHours: z.string().trim().max(500),
  freeShipThresholdPaise: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER)
})), asyncHandler(async (req, res) => {
  const input = req.body as { address: string; whatsapp: string; supportHours: string; freeShipThresholdPaise: number };
  await pool.execute(
    `INSERT INTO storefront_settings (id, store_address, whatsapp, support_hours, free_shipping_threshold_paise)
     VALUES (1, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE store_address = VALUES(store_address), whatsapp = VALUES(whatsapp),
       support_hours = VALUES(support_hours), free_shipping_threshold_paise = VALUES(free_shipping_threshold_paise),
       updated_at = CURRENT_TIMESTAMP(3)`,
    [input.address, input.whatsapp, input.supportHours, input.freeShipThresholdPaise]
  );
  res.json({ message: 'Storefront settings updated' });
}));

router.get('/shelves', asyncHandler(async (_req, res) => {
  const [items] = await pool.execute<RowDataPacket[]>(
    `SELECT id, shelf_key AS "shelfKey", name, description, is_enabled AS "isEnabled", sort_order AS "sortOrder"
     FROM storefront_shelves ORDER BY sort_order, id`
  );
  res.json({ items });
}));
router.patch('/shelves/:id', validateBody(z.object({ isEnabled: z.boolean() })), asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) throw new HttpError(400, 'Invalid shelf ID', 'VALIDATION_ERROR');
  const isEnabled = (req.body as { isEnabled: boolean }).isEnabled;
  const [result] = await pool.execute<ResultSetHeader>('UPDATE storefront_shelves SET is_enabled = ? WHERE id = ?', [isEnabled, id]);
  if (!result.affectedRows) throw new HttpError(404, 'Shelf not found', 'NOT_FOUND');
  res.json({ id, isEnabled });
}));

router.get('/audit-logs', asyncHandler(async (req, res) => {
  const limit = parsePositiveInt(req.query.limit, 100, 500);
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT id, actor_user_id AS "actorUserId", http_method AS method,
      action_path AS path, response_status AS "responseStatus", created_at AS "createdAt"
     FROM audit_logs ORDER BY created_at DESC LIMIT ?`,
    [limit]
  );
  res.json({ items: rows });
}));

const bookFields = z.object({
  publisherId: z.number({ required_error: 'publisherId is required' }).int().positive(),
  title: z.string().trim().min(1).max(500),
  subtitle: z.string().trim().max(500).nullable().optional(),
  slug: z.string().trim().min(1).max(550).regex(slugPattern),
  description: z.string().max(50000).nullable().optional(),
  isbn13: z.string().regex(/^\d{13}$/).nullable().optional(),
  languageCode: z.string().trim().regex(/^[a-zA-Z-]{2,10}$/),
  format: z.enum(['paperback', 'hardcover']).default('paperback'),
  edition: z.string().max(80).nullable().optional(),
  pageCount: z.number().int().positive().max(65535).nullable().optional(),
  publicationDate: z.string().date().nullable().optional(),
  publicationYear: z.number().int().min(1000).max(9999).nullable().optional(),
  coverImageUrl: webUrl.nullable().optional(),
  pricePaise: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
  mrpPaise: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER).nullable().optional(),
  weightGrams: z.number().int().positive().max(1000000000).nullable().optional(),
  weight: z.string().max(40).nullable().optional(),
  status: z.enum(['draft', 'active', 'archived']).default('draft'),
  authorIds: z.array(z.number().int().positive()).min(1).max(100),
  translatorIds: z.array(z.number().int().positive()).max(100).default([]),
  categoryIds: z.array(z.number().int().positive()).min(1).max(100)
});
const bookSchema = bookFields.extend({
  stockQuantity: z.number().int().nonnegative().max(1000000).default(0)
}).superRefine((value, context) => {
  if (value.mrpPaise !== null && value.mrpPaise !== undefined && value.mrpPaise < value.pricePaise) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ['mrpPaise'], message: 'MRP must be equal to or greater than the selling price' });
  }
  if (value.publicationYear != null && value.publicationDate &&
      Number(value.publicationDate.slice(0, 4)) !== value.publicationYear) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ['publicationYear'], message: 'Publication year must match publicationDate' });
  }
});

router.post('/book-covers', readCover, uploadCover);

router.get('/books', asyncHandler(async (req, res) => {
  const page = parsePositiveInt(req.query.page, 1, 100000);
  const limit = parsePositiveInt(req.query.limit, 50, 100);
  const offset = (page - 1) * limit;
  const search = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 100) : '';
  const languageAliases: Record<string, string> = { tamil: 'ta', english: 'en', malayalam: 'ml', hindi: 'hi', sanskrit: 'sa', telugu: 'te', kannada: 'kn', bengali: 'bn', marathi: 'mr', urdu: 'ur' };
  const whereSql = search
    ? "WHERE (b.title LIKE ? OR b.subtitle LIKE ? OR b.description LIKE ? OR b.isbn13 LIKE ? OR b.edition LIKE ? OR b.format LIKE ? OR b.language_code LIKE ? OR CAST(b.page_count AS CHAR) LIKE ? OR CAST(YEAR(b.publication_date) AS CHAR) LIKE ? OR CAST(b.price_paise AS CHAR) LIKE ? OR CAST(ROUND(b.price_paise / 100, 2) AS CHAR) LIKE ? OR b.language_code = ? OR EXISTS (SELECT 1 FROM book_authors ba JOIN authors a ON a.id = ba.author_id WHERE ba.book_id = b.id AND a.name LIKE ?) OR EXISTS (SELECT 1 FROM publishers fp WHERE fp.id = b.publisher_id AND fp.name LIKE ?) OR EXISTS (SELECT 1 FROM book_categories bc JOIN categories c ON c.id = bc.category_id WHERE bc.book_id = b.id AND c.name LIKE ?))"
    : '';
  const searchTerm = `%${search}%`;
  const searchValues = search
    ? [...Array(11).fill(searchTerm), languageAliases[search.toLowerCase()] ?? '', searchTerm, searchTerm, searchTerm]
    : [];
  const [countRows] = await pool.execute<(RowDataPacket & { total: string })[]>(
    `SELECT COUNT(*) AS total FROM books b ${whereSql}`,
    searchValues
  );
  const [books] = await pool.execute<RowDataPacket[]>(
    `SELECT b.id, b.title, b.subtitle, b.slug, b.description, b.cover_image_url AS "coverImageUrl",
      b.isbn13, b.language_code AS "languageCode",
      b.format, b.edition, b.page_count AS "pageCount", b.publication_date AS "publicationDate",
      YEAR(b.publication_date) AS "publicationYear", b.price_paise AS "pricePaise",
      b.mrp_paise AS "mrpPaise", b.status, p.id AS "publisherId", p.name AS "publisherName",
      i.quantity_on_hand AS "quantityOnHand",
      i.quantity_reserved AS "quantityReserved"
     FROM books b LEFT JOIN publishers p ON p.id = b.publisher_id
     LEFT JOIN inventory i ON i.book_id = b.id
     ${whereSql}
     ORDER BY b.created_at DESC LIMIT ? OFFSET ?`,
    [...searchValues, limit, offset]
  );
  if (books.length) {
    const ids = books.map((book) => book.id);
    const placeholders = ids.map(() => '?').join(', ');
    const [people] = await pool.execute<RowDataPacket[]>(
      `SELECT ba.book_id AS "bookId", a.id, a.name, a.slug, ba.author_role AS "authorRole"
       FROM book_authors ba JOIN authors a ON a.id = ba.author_id
       WHERE ba.book_id IN (${placeholders}) ORDER BY ba.sort_order, a.name`, ids
    );
    const [categories] = await pool.execute<RowDataPacket[]>(
      `SELECT bc.book_id AS "bookId", c.id, c.name, c.slug, c.parent_id AS "parentId"
       FROM book_categories bc JOIN categories c ON c.id = bc.category_id
       WHERE bc.book_id IN (${placeholders}) ORDER BY c.sort_order, c.name`, ids
    );
    const peopleByBook = new Map<string, RowDataPacket[]>();
    const categoriesByBook = new Map<string, RowDataPacket[]>();
    for (const person of people) {
      const key = String(person.bookId);
      peopleByBook.set(key, [...(peopleByBook.get(key) ?? []), person]);
    }
    for (const category of categories) {
      const key = String(category.bookId);
      categoriesByBook.set(key, [...(categoriesByBook.get(key) ?? []), category]);
    }
    for (const book of books) {
      const bookPeople = peopleByBook.get(String(book.id)) ?? [];
      book.authors = bookPeople;
      book.translatedBy = bookPeople.filter((person) => person.authorRole === 'translator')
        .map((person) => person.name).join(', ') || null;
      book.categories = categoriesByBook.get(String(book.id)) ?? [];
    }
  }
  const total = Number(countRows[0]?.total || 0);
  res.json({ items: books, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
}));

router.post('/books', validateBody(bookSchema), asyncHandler(async (req, res) => {
  const input = req.body as z.infer<typeof bookSchema>;
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [result] = await connection.execute<ResultSetHeader>(
      `INSERT INTO books (
        publisher_id, title, subtitle, slug, description, isbn13, language_code,
        format, edition, page_count, publication_date, cover_image_url,
        price_paise, mrp_paise, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id`,
      [
        input.publisherId ?? null, input.title, input.subtitle ?? null, input.slug,
        input.description ?? null, input.isbn13 ?? null, input.languageCode.toLowerCase(),
        input.format, input.edition ?? null, input.pageCount ?? null,
        input.publicationYear !== undefined
          ? (input.publicationYear === null ? null : `${input.publicationYear}-01-01`)
          : input.publicationDate ?? null,
        input.coverImageUrl ?? null, input.pricePaise,
        input.mrpPaise ?? null, input.status
      ]
    );
    const bookId = Number(result.insertId);
    await connection.execute('INSERT INTO inventory (book_id, quantity_on_hand) VALUES (?, ?)', [bookId, input.stockQuantity]);
    for (const authorId of [...new Set(input.authorIds)]) {
      await connection.execute('INSERT INTO book_authors (book_id, author_id, author_role) VALUES (?, ?, \'author\')', [bookId, authorId]);
    }
    for (const translatorId of [...new Set(input.translatorIds)]) {
      await connection.execute('INSERT INTO book_authors (book_id, author_id, author_role) VALUES (?, ?, \'translator\')', [bookId, translatorId]);
    }
    for (const categoryId of [...new Set(input.categoryIds)]) {
      await connection.execute('INSERT INTO book_categories (book_id, category_id) VALUES (?, ?)', [bookId, categoryId]);
    }
    await connection.commit();
    res.status(201).json({
      id: bookId,
      slug: input.slug,
      status: input.status,
      message: `"${input.title}" published live to storefront!`
    });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}));

router.post('/books/import', asyncHandler(async (req, res) => {
  if (typeof req.body !== 'string' || !req.body.trim()) throw new HttpError(400, 'CSV request body is required', 'VALIDATION_ERROR');
  let records: Record<string, string>[];
  try {
    records = parseCsv(req.body, { columns: true, skip_empty_lines: true, bom: true, trim: true, relax_column_count: false });
  } catch {
    throw new HttpError(400, 'CSV is malformed or has inconsistent columns', 'INVALID_CSV');
  }
  if (!records.length || records.length > 500) throw new HttpError(400, 'CSV must contain between 1 and 500 book rows', 'INVALID_CSV');
  const requiredHeaders = ['title', 'slug', 'languageCode', 'pricePaise', 'stockQuantity'];
  if (requiredHeaders.some((field) => !Object.hasOwn(records[0], field))) {
    throw new HttpError(400, `CSV header must include: ${requiredHeaders.join(', ')}`, 'INVALID_CSV');
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    for (let i = 0; i < records.length; i++) {
      const row = records[i];
      const integer = (field: string, optional = false): number | null => {
        const raw = row[field];
        if (optional && !raw) return null;
        if (!raw || !/^\d+$/.test(raw) || !Number.isSafeInteger(Number(raw))) {
          throw new HttpError(400, `Invalid ${field} at CSV row ${i + 2}`, 'INVALID_CSV');
        }
        return Number(raw);
      };
      if (!row.title || row.title.length > 500 || !row.slug || !slugPattern.test(row.slug)) {
        throw new HttpError(400, `Invalid title or slug at CSV row ${i + 2}`, 'INVALID_CSV');
      }
      const pricePaise = integer('pricePaise')!;
      const mrpPaise = integer('mrpPaise', true);
      const stockQuantity = integer('stockQuantity')!;
      if (mrpPaise !== null && mrpPaise < pricePaise) throw new HttpError(400, `MRP is below price at CSV row ${i + 2}`, 'INVALID_CSV');
      let publisherId: number | null = null;
      if (row.publisherSlug) {
        const [publisherRows] = await connection.execute<(RowDataPacket & { id: string })[]>(
          'SELECT id FROM publishers WHERE slug = ? AND status = \'active\' LIMIT 1', [row.publisherSlug]
        );
        if (!publisherRows[0]) throw new HttpError(400, `Unknown publisherSlug at CSV row ${i + 2}`, 'INVALID_CSV');
        publisherId = Number(publisherRows[0].id);
      }
      const [insert] = await connection.execute<ResultSetHeader>(
        `INSERT INTO books (publisher_id, title, slug, isbn13, language_code, format, description, cover_image_url,
          price_paise, mrp_paise, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active') RETURNING id`,
        [publisherId, row.title, row.slug, row.isbn13 || null, row.languageCode.toLowerCase(), row.format || 'paperback',
          row.description || null, row.coverImageUrl || null, pricePaise, mrpPaise]
      );
      await connection.execute('INSERT INTO inventory (book_id, quantity_on_hand) VALUES (?, ?)', [Number(insert.insertId), stockQuantity]);
    }
    await connection.commit();
    res.status(201).json({ imported: records.length });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}));

router.patch('/books/:id', validateBody(bookFields.partial()), asyncHandler(async (req, res) => {
  const bookId = Number(req.params.id);
  if (!Number.isSafeInteger(bookId) || bookId < 1) throw new HttpError(400, 'Invalid book ID', 'VALIDATION_ERROR');
  const input = req.body as Partial<z.infer<typeof bookFields>>;
  if (!Object.keys(input).length) throw new HttpError(400, 'Provide at least one book field to update', 'VALIDATION_ERROR');
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute<RowDataPacket[]>('SELECT id FROM books WHERE id = ? FOR UPDATE', [bookId]);
    if (!rows[0]) throw new HttpError(404, 'Book not found', 'NOT_FOUND');
    const columns: Record<string, string> = {
      publisherId: 'publisher_id', title: 'title', subtitle: 'subtitle', slug: 'slug', description: 'description',
      isbn13: 'isbn13', languageCode: 'language_code', format: 'format', edition: 'edition', pageCount: 'page_count',
      coverImageUrl: 'cover_image_url', pricePaise: 'price_paise',
      mrpPaise: 'mrp_paise', status: 'status'
    };
    const fields = Object.entries(input).filter(([key]) => columns[key]) as Array<[
      string,
      string | number | null | number[]
    ]>;
    if (input.publicationDate !== undefined || input.publicationYear !== undefined) {
      const publicationDate = input.publicationYear !== undefined
        ? (input.publicationYear === null ? null : `${input.publicationYear}-01-01`)
        : input.publicationDate;
      fields.push(['publicationDate', publicationDate ?? null]);
      columns.publicationDate = 'publication_date';
    }
    if (fields.length) {
      const assignments = fields.map(([key]) => `\`${columns[key]}\` = ?`).join(', ');
      await connection.execute(`UPDATE books SET ${assignments}, updated_at = CURRENT_TIMESTAMP(3) WHERE id = ?`, [
        ...fields.map(([key, value]) => key === 'languageCode' && typeof value === 'string' ? value.toLowerCase() : value ?? null), bookId
      ]);
    }
    if (input.authorIds) {
      await connection.execute('DELETE FROM book_authors WHERE book_id = ? AND author_role = \'author\'', [bookId]);
      for (const authorId of [...new Set(input.authorIds)]) {
        await connection.execute('INSERT INTO book_authors (book_id, author_id, author_role) VALUES (?, ?, \'author\')', [bookId, authorId]);
      }
    }
    if (input.translatorIds) {
      await connection.execute('DELETE FROM book_authors WHERE book_id = ? AND author_role = \'translator\'', [bookId]);
      for (const translatorId of [...new Set(input.translatorIds)]) {
        await connection.execute('INSERT INTO book_authors (book_id, author_id, author_role) VALUES (?, ?, \'translator\')', [bookId, translatorId]);
      }
    }
    if (input.categoryIds) {
      await connection.execute('DELETE FROM book_categories WHERE book_id = ?', [bookId]);
      for (const categoryId of [...new Set(input.categoryIds)]) {
        await connection.execute('INSERT INTO book_categories (book_id, category_id) VALUES (?, ?)', [bookId, categoryId]);
      }
    }
    await connection.commit();
    res.json({ id: bookId, message: 'Book updated' });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}));

const slug = z.string().trim().min(1).max(220).regex(slugPattern);
const publisherFields = z.object({
  name: z.string().trim().min(1).max(200), slug, description: z.string().nullable().optional(),
  logoUrl: webUrl.nullable().optional(), websiteUrl: webUrl.nullable().optional(), status: z.enum(['active', 'inactive']).optional()
});
const authorFields = z.object({ name: z.string().trim().min(1).max(200), slug, biography: z.string().nullable().optional() });
const categoryFields = z.object({
  parentId: z.number().int().positive().nullable().optional(), name: z.string().trim().min(1).max(160), slug,
  description: z.string().nullable().optional(), sortOrder: z.number().int().min(-100000).max(100000).optional(),
  isActive: z.boolean().optional()
});

router.get('/publishers', asyncHandler(async (_req, res) => {
  const [items] = await pool.execute<RowDataPacket[]>(
    `SELECT id, name, slug, description, logo_url AS "logoUrl", website_url AS "websiteUrl", status
     FROM publishers ORDER BY name LIMIT 500`
  );
  res.json({ items });
}));
router.post('/publishers', validateBody(publisherFields), asyncHandler(async (req, res) => {
  const input = req.body as z.infer<typeof publisherFields>;
  const [result] = await pool.execute<ResultSetHeader>(
    `INSERT INTO publishers (name, slug, description, logo_url, website_url, status) VALUES (?, ?, ?, ?, ?, ?) RETURNING id`,
    [input.name, input.slug, input.description ?? null, input.logoUrl ?? null, input.websiteUrl ?? null, input.status ?? 'active']
  );
  res.status(201).json({ id: Number(result.insertId), slug: input.slug });
}));
router.patch('/publishers/:id', validateBody(publisherFields.partial()), asyncHandler(async (req, res) => {
  await updateCatalogEntity('publishers', Number(req.params.id), req.body, {
    name: 'name', slug: 'slug', description: 'description', logoUrl: 'logo_url', websiteUrl: 'website_url', status: 'status'
  });
  res.json({ id: Number(req.params.id), message: 'Publisher updated' });
}));
router.delete('/publishers/:id', asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) throw new HttpError(400, 'Invalid publisher ID', 'VALIDATION_ERROR');
  const [references] = await pool.execute<(RowDataPacket & { total: number })[]>(
    'SELECT COUNT(*) AS total FROM books WHERE publisher_id = ?', [id]
  );
  if (Number(references[0]?.total ?? 0) > 0) {
    throw new HttpError(409, 'This publisher is linked to books. Set it inactive instead of deleting it.', 'MASTER_IN_USE');
  }
  const [result] = await pool.execute<ResultSetHeader>('DELETE FROM publishers WHERE id = ?', [id]);
  if (!result.affectedRows) throw new HttpError(404, 'Publisher not found', 'NOT_FOUND');
  res.status(204).end();
}));

router.get('/authors', asyncHandler(async (_req, res) => {
  const [items] = await pool.execute<RowDataPacket[]>('SELECT id, name, slug, biography FROM authors ORDER BY name LIMIT 1000');
  res.json({ items });
}));
router.post('/authors', validateBody(authorFields), asyncHandler(async (req, res) => {
  const input = req.body as z.infer<typeof authorFields>;
  const [result] = await pool.execute<ResultSetHeader>(
    'INSERT INTO authors (name, slug, biography) VALUES (?, ?, ?) RETURNING id', [input.name, input.slug, input.biography ?? null]
  );
  res.status(201).json({ id: Number(result.insertId), slug: input.slug });
}));
router.patch('/authors/:id', validateBody(authorFields.partial()), asyncHandler(async (req, res) => {
  await updateCatalogEntity('authors', Number(req.params.id), req.body, { name: 'name', slug: 'slug', biography: 'biography' });
  res.json({ id: Number(req.params.id), message: 'Author updated' });
}));
router.delete('/authors/:id', asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) throw new HttpError(400, 'Invalid author ID', 'VALIDATION_ERROR');
  const [references] = await pool.execute<(RowDataPacket & { total: number })[]>(
    'SELECT COUNT(*) AS total FROM book_authors WHERE author_id = ?', [id]
  );
  if (Number(references[0]?.total ?? 0) > 0) {
    throw new HttpError(409, 'This author is linked to books. Remove the book links before deleting the author.', 'MASTER_IN_USE');
  }
  const [result] = await pool.execute<ResultSetHeader>('DELETE FROM authors WHERE id = ?', [id]);
  if (!result.affectedRows) throw new HttpError(404, 'Author not found', 'NOT_FOUND');
  res.status(204).end();
}));

router.get('/categories', asyncHandler(async (_req, res) => {
  const [items] = await pool.execute<RowDataPacket[]>(
    `SELECT id, parent_id AS "parentId", name, slug, description, sort_order AS "sortOrder", is_active AS "isActive"
     FROM categories ORDER BY sort_order, name LIMIT 1000`
  );
  res.json({ items });
}));
router.post('/categories', validateBody(categoryFields), asyncHandler(async (req, res) => {
  const input = req.body as z.infer<typeof categoryFields>;
  const [result] = await pool.execute<ResultSetHeader>(
    `INSERT INTO categories (parent_id, name, slug, description, sort_order, is_active) VALUES (?, ?, ?, ?, ?, ?) RETURNING id`,
    [input.parentId ?? null, input.name, input.slug, input.description ?? null, input.sortOrder ?? 0, input.isActive ?? true]
  );
  res.status(201).json({ id: Number(result.insertId), slug: input.slug });
}));
router.patch('/categories/:id', validateBody(categoryFields.partial()), asyncHandler(async (req, res) => {
  await updateCatalogEntity('categories', Number(req.params.id), req.body, {
    parentId: 'parent_id', name: 'name', slug: 'slug', description: 'description', sortOrder: 'sort_order', isActive: 'is_active'
  });
  res.json({ id: Number(req.params.id), message: 'Category updated' });
}));
router.delete('/categories/:id', asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) throw new HttpError(400, 'Invalid category ID', 'VALIDATION_ERROR');
  const [references] = await pool.execute<(RowDataPacket & { total: number })[]>(
    'SELECT COUNT(*) AS total FROM book_categories WHERE category_id = ?', [id]
  );
  if (Number(references[0]?.total ?? 0) > 0) {
    throw new HttpError(409, 'This category is assigned to books. Deactivate it instead of deleting it.', 'MASTER_IN_USE');
  }
  const [result] = await pool.execute<ResultSetHeader>('DELETE FROM categories WHERE id = ?', [id]);
  if (!result.affectedRows) throw new HttpError(404, 'Category not found', 'NOT_FOUND');
  res.status(204).end();
}));

async function updateCatalogEntity(
  table: 'publishers' | 'authors' | 'categories', id: number, body: Record<string, unknown>, columns: Record<string, string>
): Promise<void> {
  if (!Number.isSafeInteger(id) || id < 1) throw new HttpError(400, 'Invalid ID', 'VALIDATION_ERROR');
  const fields = Object.entries(body).filter(([key]) => columns[key]);
  if (!fields.length) throw new HttpError(400, 'Provide at least one field to update', 'VALIDATION_ERROR');
  const [existing] = await pool.execute<RowDataPacket[]>(`SELECT id FROM ${table} WHERE id = ? LIMIT 1`, [id]);
  if (!existing[0]) throw new HttpError(404, 'Record not found', 'NOT_FOUND');
  const assignments = fields.map(([key]) => `\`${columns[key]}\` = ?`).join(', ');
  await pool.execute(
    `UPDATE ${table} SET ${assignments}, updated_at = CURRENT_TIMESTAMP(3) WHERE id = ?`,
    [...fields.map(([, value]) => value ?? null), id] as (string | number | boolean | null)[]
  );
}

router.put('/books/:id/inventory', validateBody(z.object({
  quantityOnHand: z.number().int().nonnegative().max(1000000)
})), asyncHandler(async (req, res) => {
  const bookId = Number(req.params.id);
  const quantityOnHand = (req.body as { quantityOnHand: number }).quantityOnHand;
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [inventoryRows] = await connection.execute<RowDataPacket[]>('SELECT book_id FROM inventory WHERE book_id = ? FOR UPDATE', [bookId]);
    if (inventoryRows[0]) {
      await connection.execute('UPDATE inventory SET quantity_on_hand = ? WHERE book_id = ?', [quantityOnHand, bookId]);
    } else {
      const [books] = await connection.execute<RowDataPacket[]>('SELECT id FROM books WHERE id = ?', [bookId]);
      if (!books[0]) throw new HttpError(404, 'Book not found', 'NOT_FOUND');
      await connection.execute('INSERT INTO inventory (book_id, quantity_on_hand) VALUES (?, ?)', [bookId, quantityOnHand]);
    }
    await connection.commit();
    res.json({ bookId, quantityOnHand, message: `Inventory updated to ${quantityOnHand} copies.` });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}));

router.get('/coupons', asyncHandler(async (_req, res) => {
  const [coupons] = await pool.execute<RowDataPacket[]>(
    `SELECT id, code, discount_type AS "discountType", discount_value AS "discountValue",
      minimum_order_paise AS "minimumOrderPaise", maximum_discount_paise AS "maximumDiscountPaise",
      starts_at AS "startsAt", ends_at AS "endsAt", usage_limit AS "usageLimit",
      used_count AS "usedCount", is_active AS "isActive"
     FROM coupons ORDER BY created_at DESC LIMIT 500`
  );
  res.json({ items: coupons });
}));

router.post('/coupons', validateBody(z.object({
  code: z.string().trim().min(3).max(40).transform((value) => value.toUpperCase()),
  discountType: z.enum(['fixed', 'percent']),
  discountValue: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
  minimumOrderPaise: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER).default(0),
  maximumDiscountPaise: z.number().int().positive().max(Number.MAX_SAFE_INTEGER).nullable().optional(),
  startsAt: z.string().datetime().nullable().optional(),
  endsAt: z.string().datetime().nullable().optional(),
  usageLimit: z.number().int().positive().max(1000000000).nullable().optional()
})), asyncHandler(async (req, res) => {
  const input = req.body as any;
  const [result] = await pool.execute<ResultSetHeader>(
    `INSERT INTO coupons (code, discount_type, discount_value, minimum_order_paise, maximum_discount_paise, starts_at, ends_at, usage_limit)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?) RETURNING id`,
    [input.code, input.discountType, input.discountValue, input.minimumOrderPaise, input.maximumDiscountPaise ?? null,
      input.startsAt ?? null, input.endsAt ?? null, input.usageLimit ?? null]
  );
  res.status(201).json({
    id: Number(result.insertId),
    code: input.code,
    message: `New promo code "${input.code}" created and active!`
  });
}));

router.patch('/coupons/:id/status', validateBody(z.object({ isActive: z.boolean() })), asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const isActive = (req.body as { isActive: boolean }).isActive;
  await pool.execute('UPDATE coupons SET is_active = ? WHERE id = ?', [isActive, id]);
  res.json({ id, isActive, message: `Promo code ${isActive ? 'activated' : 'deactivated'}.` });
}));

router.get('/customers', asyncHandler(async (req, res) => {
  const page = parsePositiveInt(req.query.page, 1, 100000);
  const limit = parsePositiveInt(req.query.limit, 50, 100);
  const offset = (page - 1) * limit;
  const search = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 100) : '';
  const whereSql = search ? 'AND (u.full_name LIKE ? OR u.email LIKE ? OR u.phone LIKE ?)' : '';
  const searchTerm = `%${search}%`;
  const values = search ? [searchTerm, searchTerm, searchTerm] : [];
  const [countRows] = await pool.execute<(RowDataPacket & { total: string })[]>(
    `SELECT COUNT(*) AS total FROM users u WHERE u.role = 'customer' ${whereSql}`,
    values
  );
  const [customers] = await pool.execute<RowDataPacket[]>(
    `SELECT u.id, u.full_name AS "fullName", u.email, u.phone,
      COUNT(o.id) AS "orderCount",
      COALESCE(SUM(CASE WHEN o.status <> 'cancelled' THEN o.total_paise ELSE 0 END), 0) AS "totalSpentPaise",
      u.created_at AS "createdAt"
     FROM users u LEFT JOIN orders o ON o.user_id = u.id
     WHERE u.role = 'customer' ${whereSql}
     GROUP BY u.id ORDER BY u.created_at DESC LIMIT ? OFFSET ?`,
    [...values, limit, offset]
  );
  const total = Number(countRows[0]?.total || 0);
  res.json({ items: customers, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
}));

router.get('/orders', asyncHandler(async (req, res) => {
  const page = parsePositiveInt(req.query.page, 1, 100000);
  const limit = parsePositiveInt(req.query.limit, 50, 100);
  const offset = (page - 1) * limit;
  const filters: string[] = [];
  const values: string[] = [];
  if (typeof req.query.status === 'string') {
    if (!['processing', 'shipped', 'delivered', 'cancelled'].includes(req.query.status)) {
      throw new HttpError(400, 'Invalid order status filter', 'VALIDATION_ERROR');
    }
    filters.push('o.status = ?');
    values.push(req.query.status);
  }
  const search = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 100) : '';
  if (search) {
    const term = `%${search}%`;
    filters.push('(o.order_number LIKE ? OR u.full_name LIKE ? OR u.email LIKE ? OR o.shipping_phone LIKE ? OR o.status LIKE ? OR EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.title_snapshot LIKE ?))');
    values.push(term, term, term, term, term, term);
  }
  const whereSql = filters.length ? `WHERE ${filters.join(' AND ')}` : '';
  const [countRows] = await pool.execute<(RowDataPacket & { total: string })[]>(
    `SELECT COUNT(*) AS total FROM orders o JOIN users u ON u.id = o.user_id ${whereSql}`,
    values
  );
  const [orders] = await pool.execute<RowDataPacket[]>(
    `SELECT o.id, o.order_number AS "orderNumber", o.user_id AS "userId",
      u.full_name AS "customerName", u.email AS "customerEmail",
      o.shipping_phone AS phone, o.status,
      o.total_paise AS "totalPaise", o.created_at AS "createdAt"
     FROM orders o
     JOIN users u ON u.id = o.user_id
     ${whereSql}
     ORDER BY o.created_at DESC LIMIT ? OFFSET ?`,
    [...values, limit, offset]
  );
  if (orders.length) {
    const ids = orders.map(order => order.id);
    const placeholders = ids.map(() => '?').join(', ');
    const [orderItems] = await pool.execute<(RowDataPacket & { orderId: number })[]>(
      `SELECT order_id AS "orderId", title_snapshot AS title, quantity
       FROM order_items WHERE order_id IN (${placeholders}) ORDER BY order_id, id`,
      ids
    );
    const itemsByOrder = new Map<string, RowDataPacket[]>();
    for (const item of orderItems) {
      const key = String(item.orderId);
      itemsByOrder.set(key, [...(itemsByOrder.get(key) ?? []), item]);
    }
    for (const order of orders) order.items = itemsByOrder.get(String(order.id)) ?? [];
  }
  const total = Number(countRows[0]?.total || 0);
  res.json({ items: orders, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
}));

router.get('/orders/:id', asyncHandler(async (req, res) => {
  const orderId = Number(req.params.id);
  const [orders] = await pool.execute<RowDataPacket[]>(
    `SELECT o.*, u.full_name AS "customerName", u.email AS "customerEmail"
     FROM orders o JOIN users u ON u.id = o.user_id WHERE o.id = ?`,
    [orderId]
  );
  if (!orders[0]) throw new HttpError(404, 'Order not found', 'NOT_FOUND');
  const [items] = await pool.execute<RowDataPacket[]>(
    `SELECT title_snapshot AS title, isbn13_snapshot AS isbn13,
      unit_price_paise AS "unitPricePaise", quantity, line_total_paise AS "lineTotalPaise"
     FROM order_items WHERE order_id = ? ORDER BY id`,
    [orderId]
  );
  res.json({ ...orders[0], items });
}));

const orderStatusSchema = z.object({
  status: z.enum(['processing', 'shipped', 'delivered', 'cancelled']),
  carrier: z.string().trim().max(80).optional(),
  trackingNumber: z.string().trim().max(160).optional(),
  trackingUrl: webUrl.optional()
});

router.patch('/orders/:id/status', validateBody(orderStatusSchema), asyncHandler(async (req, res) => {
  const orderId = Number(req.params.id);
  if (!Number.isSafeInteger(orderId) || orderId < 1) throw new HttpError(400, 'Invalid order ID', 'VALIDATION_ERROR');
  const input = req.body as z.infer<typeof orderStatusSchema>;
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [orders] = await connection.execute<(RowDataPacket & { status: string })[]>(
      'SELECT status FROM orders WHERE id = ? FOR UPDATE', [orderId]
    );
    if (!orders[0]) throw new HttpError(404, 'Order not found', 'NOT_FOUND');
    const previousStatus = orders[0].status;
    await connection.execute('UPDATE orders SET status = ? WHERE id = ?', [input.status, orderId]);
    await connection.execute(
      'INSERT INTO order_status_history (order_id, from_status, to_status, changed_by_user_id, note) VALUES (?, ?, ?, ?, ?)',
      [orderId, previousStatus, input.status, req.user!.id, 'Updated by administrator']
    );
    if (input.carrier || input.trackingNumber || input.trackingUrl || input.status === 'shipped' || input.status === 'delivered') {
      const [shipments] = await connection.execute<(RowDataPacket & { id: string })[]>(
        'SELECT id FROM shipments WHERE order_id = ? ORDER BY id DESC LIMIT 1 FOR UPDATE', [orderId]
      );
      const shipmentStatus = input.status === 'shipped' ? 'shipped' : input.status === 'delivered' ? 'delivered' : 'pending';
      if (shipments[0]) {
        await connection.execute(
          `UPDATE shipments SET carrier = COALESCE(?, carrier), tracking_number = COALESCE(?, tracking_number),
            tracking_url = COALESCE(?, tracking_url), status = ?,
            shipped_at = IF(? = 'shipped' AND shipped_at IS NULL, CURRENT_TIMESTAMP(3), shipped_at),
            delivered_at = IF(? = 'delivered', CURRENT_TIMESTAMP(3), delivered_at) WHERE id = ?`,
          [input.carrier ?? null, input.trackingNumber ?? null, input.trackingUrl ?? null, shipmentStatus, input.status, input.status, shipments[0].id]
        );
      } else {
        await connection.execute(
          `INSERT INTO shipments (order_id, carrier, tracking_number, tracking_url, status, shipped_at, delivered_at)
           VALUES (?, ?, ?, ?, ?, IF(? = 'shipped', CURRENT_TIMESTAMP(3), NULL), IF(? = 'delivered', CURRENT_TIMESTAMP(3), NULL))`,
          [orderId, input.carrier ?? null, input.trackingNumber ?? null, input.trackingUrl ?? null, shipmentStatus, input.status, input.status]
        );
      }
    }
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
  res.json({ id: orderId, status: input.status, message: `Order #${orderId} status updated to ${input.status}.` });
}));

router.get('/reviews/pending', asyncHandler(async (_req, res) => {
  const [reviews] = await pool.execute<RowDataPacket[]>(
    `SELECT r.id, r.user_id AS "userId", u.full_name AS "userName", r.book_id AS "bookId",
      b.title AS "bookTitle", r.rating, r.title, r.body, r.created_at AS "createdAt"
     FROM reviews r JOIN users u ON u.id = r.user_id JOIN books b ON b.id = r.book_id
     WHERE r.status = 'pending' ORDER BY r.created_at LIMIT 200`
  );
  res.json({ items: reviews });
}));

router.patch('/reviews/:id', validateBody(z.object({ status: z.enum(['approved', 'rejected']) })), asyncHandler(async (req, res) => {
  const reviewId = Number(req.params.id);
  const status = (req.body as { status: 'approved' | 'rejected' }).status;
  await pool.execute("UPDATE reviews SET status = ? WHERE id = ? AND status = 'pending'", [status, reviewId]);
  res.json({ id: reviewId, status, message: `Review ${status} successfully.` });
}));

router.get('/hero-slides', asyncHandler(async (_req, res) => {
  const items = await listHeroSlides(pool);
  res.json({ items, maxSlides: MAX_HERO_SLIDES });
}));

router.post('/hero-slides', validateBody(heroSlideSchema), asyncHandler(async (req, res) => {
  const input = req.body as z.infer<typeof heroSlideSchema>;
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [existingRows] = await connection.execute<(RowDataPacket & { id: string; sort_order: number })[]>(
      'SELECT id, sort_order FROM hero_showcase_slides ORDER BY sort_order ASC FOR UPDATE'
    );
    if (existingRows.length >= MAX_HERO_SLIDES) {
      throw new HttpError(
        409,
        `Maximum ${MAX_HERO_SLIDES} hero showcase slides allowed. Please edit and save an existing slide, or delete one first.`,
        'MAX_SLIDES_REACHED'
      );
    }

    const usedOrders = new Set(existingRows.map((row) => Number(row.sort_order)));
    let sortOrder = input.sortOrder;
    if (sortOrder === undefined) {
      const nextFree = [1, 2, 3, 4, 5].find((slot) => !usedOrders.has(slot));
      if (!nextFree) {
        throw new HttpError(409, `Maximum ${MAX_HERO_SLIDES} hero showcase slides allowed.`, 'MAX_SLIDES_REACHED');
      }
      sortOrder = nextFree;
    } else if (usedOrders.has(sortOrder)) {
      throw new HttpError(
        409,
        `Display order slot #${sortOrder} is already occupied. Choose another position (1–5) or edit the existing entry.`,
        'SORT_ORDER_CONFLICT'
      );
    }

    const [books] = await connection.execute<(RowDataPacket & { id: string; title: string; status: string })[]>(
      "SELECT id, title, status FROM books WHERE id = ? AND status = 'active' LIMIT 1",
      [input.bookId]
    );
    if (!books[0]) {
      throw new HttpError(404, 'Selected book was not found or is not active', 'BOOK_NOT_FOUND');
    }

    const [result] = await connection.execute<ResultSetHeader>(
      `INSERT INTO hero_showcase_slides (book_id, heading, subheading, description, cta_label, theme, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING id`,
      [
        input.bookId,
        input.heading,
        input.subheading?.trim() || null,
        input.description?.trim() || null,
        input.ctaLabel,
        input.theme,
        sortOrder
      ]
    );
    const createdId = Number(result.insertId);
    const [created] = await listHeroSlides(connection, { id: createdId });
    await connection.commit();
    res.status(201).json({
      item: created,
      maxSlides: MAX_HERO_SLIDES,
      message: `Added "${books[0].title}" under "${input.heading}" in showcase slot #${sortOrder}!`
    });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}));

router.put('/hero-slides/:id', validateBody(heroSlideSchema), asyncHandler(async (req, res) => {
  const slideId = Number(req.params.id);
  if (!Number.isSafeInteger(slideId) || slideId < 1) {
    throw new HttpError(400, 'Invalid hero slide ID', 'VALIDATION_ERROR');
  }
  const input = req.body as z.infer<typeof heroSlideSchema>;
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [existingRows] = await connection.execute<(RowDataPacket & { id: string; sort_order: number })[]>(
      'SELECT id, sort_order FROM hero_showcase_slides FOR UPDATE'
    );
    const current = existingRows.find((row) => Number(row.id) === slideId);
    if (!current) {
      throw new HttpError(404, 'Hero showcase slide not found', 'NOT_FOUND');
    }

    const sortOrder = input.sortOrder ?? Number(current.sort_order);
    const conflicting = existingRows.find((row) => Number(row.sort_order) === sortOrder && Number(row.id) !== slideId);
    if (conflicting) {
      throw new HttpError(
        409,
        `Display order slot #${sortOrder} is already assigned to another entry. Pick an empty position or edit that entry.`,
        'SORT_ORDER_CONFLICT'
      );
    }

    const [books] = await connection.execute<(RowDataPacket & { id: string; title: string })[]>(
      "SELECT id, title FROM books WHERE id = ? AND status = 'active' LIMIT 1",
      [input.bookId]
    );
    if (!books[0]) {
      throw new HttpError(404, 'Selected book was not found or is not active', 'BOOK_NOT_FOUND');
    }

    await connection.execute(
      `UPDATE hero_showcase_slides
       SET book_id = ?, heading = ?, subheading = ?, description = ?, cta_label = ?, theme = ?, sort_order = ?, updated_at = CURRENT_TIMESTAMP(3)
       WHERE id = ?`,
      [
        input.bookId,
        input.heading,
        input.subheading?.trim() || null,
        input.description?.trim() || null,
        input.ctaLabel,
        input.theme,
        sortOrder,
        slideId
      ]
    );
    const [updated] = await listHeroSlides(connection, { id: slideId });
    await connection.commit();
    res.json({
      item: updated,
      maxSlides: MAX_HERO_SLIDES,
      message: `Updated showcase slot #${sortOrder} with "${books[0].title}"!`
    });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}));

router.delete('/hero-slides/:id', asyncHandler(async (req, res) => {
  const slideId = Number(req.params.id);
  if (!Number.isSafeInteger(slideId) || slideId < 1) {
    throw new HttpError(400, 'Invalid hero slide ID', 'VALIDATION_ERROR');
  }
  const [result] = await pool.execute<ResultSetHeader>('DELETE FROM hero_showcase_slides WHERE id = ?', [slideId]);
  if (!result.affectedRows) {
    throw new HttpError(404, 'Hero showcase slide not found', 'NOT_FOUND');
  }
  res.json({
    id: slideId,
    maxSlides: MAX_HERO_SLIDES,
    message: 'Hero showcase slide deleted. Slot is now open for a new entry.'
  });
}));

export default router;
