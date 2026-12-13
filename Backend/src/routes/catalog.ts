import { Router } from 'express';
import { pool, type RowDataPacket } from '../db/pool';
import { asyncHandler } from '../lib/async-handler';
import { HttpError } from '../lib/errors';
import { parsePositiveInt } from '../lib/validation';
import { listHeroSlides, MAX_HERO_SLIDES } from '../lib/hero-slides';

const router = Router();

router.get('/storefront/settings', asyncHandler(async (_req, res) => {
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT store_address AS address, whatsapp, support_hours AS "supportHours",
      free_shipping_threshold_paise AS "freeShipThresholdPaise"
     FROM storefront_settings WHERE id = 1`
  );
  res.json(rows[0] ?? { address: '', whatsapp: '', supportHours: '', freeShipThresholdPaise: 200000 });
}));

router.get('/storefront/shelves', asyncHandler(async (_req, res) => {
  const [items] = await pool.execute<RowDataPacket[]>(
    `SELECT shelf_key AS "shelfKey", name, description, sort_order AS "sortOrder"
     FROM storefront_shelves WHERE is_enabled = TRUE ORDER BY sort_order, id`
  );
  res.json({ items });
}));

router.get('/book-facets', asyncHandler(async (_req, res) => {
  const [rows] = await pool.execute<RowDataPacket[]>(
    "SELECT DISTINCT language_code AS code FROM books WHERE status = 'active' ORDER BY language_code"
  );
  res.json({ languages: rows.map(row => row.code) });
}));

router.get('/books', asyncHandler(async (req, res) => {
  const page = parsePositiveInt(req.query.page, 1, 100000);
  const limit = parsePositiveInt(req.query.limit, 24, 100);
  const offset = (page - 1) * limit;
  const where: string[] = ["b.status = 'active'"];
  const values: Array<string | number> = [];
  const optionalPrice = (value: unknown, name: string): number | undefined => {
    if (value === undefined) return undefined;
    if (typeof value !== 'string' || !/^\d+$/.test(value) || !Number.isSafeInteger(Number(value))) {
      throw new HttpError(400, `${name} must be a non-negative integer in paise`, 'VALIDATION_ERROR');
    }
    return Number(value);
  };

  const languageAliases: Record<string, string> = {
    tamil: 'ta', english: 'en', malayalam: 'ml', hindi: 'hi', sanskrit: 'sa', telugu: 'te',
    kannada: 'kn', bengali: 'bn', marathi: 'mr', urdu: 'ur'
  };

  if (typeof req.query.q === 'string' && req.query.q.trim()) {
    where.push('(b.title LIKE ? OR b.subtitle LIKE ? OR b.description LIKE ? OR b.isbn13 LIKE ? OR ' +
      'b.edition LIKE ? OR b.format LIKE ? OR b.language_code LIKE ? OR ' +
      'CAST(b.page_count AS CHAR) LIKE ? OR CAST(YEAR(b.publication_date) AS CHAR) LIKE ? OR ' +
      'CAST(b.price_paise AS CHAR) LIKE ? OR CAST(b.mrp_paise AS CHAR) LIKE ? OR ' +
      'CAST(ROUND(b.price_paise / 100, 2) AS CHAR) LIKE ? OR b.language_code = ? OR EXISTS (' +
      'SELECT 1 FROM book_authors ba JOIN authors a ON a.id = ba.author_id ' +
      'WHERE ba.book_id = b.id AND a.name LIKE ?) OR EXISTS (' +
      'SELECT 1 FROM publishers fp WHERE fp.id = b.publisher_id AND fp.name LIKE ?) OR EXISTS (' +
      'SELECT 1 FROM book_categories fbc JOIN categories fc ON fc.id = fbc.category_id ' +
      'WHERE fbc.book_id = b.id AND fc.name LIKE ?))');
    const term = `%${req.query.q.trim().slice(0, 100)}%`;
    const languageSearch = languageAliases[req.query.q.trim().toLowerCase()] ?? '';
    values.push(term, term, term, term, term, term, term, term, term, term, term, term, languageSearch, term, term, term);
  }
  if (req.query.language !== undefined &&
    (typeof req.query.language !== 'string' ||
      (!/^[a-zA-Z-]{2,10}$/.test(req.query.language) && !Object.hasOwn(languageAliases, req.query.language.trim().toLowerCase())))) {
    throw new HttpError(400, 'Invalid language filter', 'VALIDATION_ERROR');
  }
  if (typeof req.query.language === 'string') {
    where.push('b.language_code = ?');
    const requestedLanguage = req.query.language.trim().toLowerCase();
    values.push(languageAliases[requestedLanguage] ?? requestedLanguage);
  }
  if (typeof req.query.publisher === 'string') {
    where.push('EXISTS (SELECT 1 FROM publishers fp WHERE fp.id = b.publisher_id AND (fp.slug = ? OR fp.name = ?) AND fp.status = ?)');
    values.push(req.query.publisher.slice(0, 220), req.query.publisher.slice(0, 200), 'active');
  }
  if (typeof req.query.author === 'string' && req.query.author.trim()) {
    where.push('EXISTS (SELECT 1 FROM book_authors fa JOIN authors a ON a.id = fa.author_id ' +
      'WHERE fa.book_id = b.id AND (a.slug = ? OR a.name = ?))');
    values.push(req.query.author.slice(0, 220), req.query.author.slice(0, 200));
  }
  if (typeof req.query.category === 'string') {
    where.push('EXISTS (SELECT 1 FROM book_categories bc JOIN categories c ON c.id = bc.category_id ' +
      'WHERE bc.book_id = b.id AND (c.slug = ? OR c.name = ?) AND c.is_active = TRUE)');
    values.push(req.query.category.slice(0, 180), req.query.category.slice(0, 160));
  }
  if (typeof req.query.subject === 'string') {
    where.push('EXISTS (SELECT 1 FROM book_categories sbc JOIN categories sc ON sc.id = sbc.category_id ' +
      'WHERE sbc.book_id = b.id AND (sc.slug = ? OR sc.name = ?) AND sc.is_active = TRUE)');
    values.push(req.query.subject.slice(0, 180), req.query.subject.slice(0, 160));
  }
  const minPrice = optionalPrice(req.query.minPrice, 'minPrice');
  const maxPrice = optionalPrice(req.query.maxPrice, 'maxPrice');
  if (minPrice !== undefined) {
    where.push('b.price_paise >= ?');
    values.push(minPrice);
  }
  if (maxPrice !== undefined) {
    where.push('b.price_paise <= ?');
    values.push(maxPrice);
  }
  if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
    throw new HttpError(400, 'minPrice cannot exceed maxPrice', 'VALIDATION_ERROR');
  }
  if (req.query.inStock === 'true') {
    where.push('EXISTS (SELECT 1 FROM inventory i WHERE i.book_id = b.id AND i.quantity_on_hand > i.quantity_reserved)');
  }

  const sortMap: Record<string, string> = {
    newest: 'b.created_at DESC, b.id DESC',
    price_asc: 'b.price_paise ASC, b.id DESC',
    price_desc: 'b.price_paise DESC, b.id DESC',
    title: 'b.title ASC, b.id DESC'
  };
  if (req.query.sort !== undefined &&
    (typeof req.query.sort !== 'string' || !Object.prototype.hasOwnProperty.call(sortMap, req.query.sort))) {
    throw new HttpError(400, 'Invalid sort option', 'VALIDATION_ERROR');
  }
  const sort = typeof req.query.sort === 'string' ? sortMap[req.query.sort] : undefined;
  const whereSql = where.join(' AND ');

  const [countRows] = await pool.execute<(RowDataPacket & { total: string })[]>(
    `SELECT COUNT(*) AS total FROM books b WHERE ${whereSql}`,
    values
  );
  const [books] = await pool.execute<(RowDataPacket & Record<string, unknown>)[]>(
    `SELECT b.id, b.title, b.subtitle, b.slug, b.isbn13, b.language_code AS "languageCode",
      b.format, b.edition, b.page_count AS "pageCount", b.publication_date AS "publicationDate",
      YEAR(b.publication_date) AS "publicationYear", b.cover_image_url AS "coverImageUrl",
      b.price_paise AS "pricePaise", b.mrp_paise AS "mrpPaise",
      p.id AS "publisherId", p.name AS "publisherName", p.slug AS "publisherSlug",
      COALESCE(i.quantity_on_hand - i.quantity_reserved, 0) AS "availableQuantity"
     FROM books b
     LEFT JOIN publishers p ON p.id = b.publisher_id
     LEFT JOIN inventory i ON i.book_id = b.id
     WHERE ${whereSql}
     ORDER BY ${sort ?? sortMap.newest}
     LIMIT ? OFFSET ?`,
    [...values, limit, offset]
  );

  if (books.length > 0) {
    const bookIds = books.map((b) => b.id);
    const placeholders = bookIds.map(() => '?').join(', ');
    const [authorRows] = await pool.execute<(RowDataPacket & {
      bookId: number; id: number; name: string; slug: string; authorRole: string;
    })[]>(
      `SELECT ba.book_id AS "bookId", a.id, a.name, a.slug, ba.author_role AS "authorRole"
       FROM book_authors ba JOIN authors a ON a.id = ba.author_id
       WHERE ba.book_id IN (${placeholders}) ORDER BY ba.sort_order, a.name`,
      bookIds
    );
    const [categoryRows] = await pool.execute<(RowDataPacket & {
      bookId: number; id: number; name: string; slug: string; parentId: number | null;
    })[]>(
      `SELECT bc.book_id AS "bookId", c.id, c.name, c.slug, c.parent_id AS "parentId"
       FROM book_categories bc JOIN categories c ON c.id = bc.category_id
       WHERE bc.book_id IN (${placeholders}) AND c.is_active = TRUE ORDER BY c.sort_order, c.name`,
      bookIds
    );
    const authorsByBook = new Map<string, typeof authorRows>();
    for (const row of authorRows) {
      const key = String(row.bookId);
      const list = authorsByBook.get(key) ?? [];
      list.push(row);
      authorsByBook.set(key, list);
    }
    const categoriesByBook = new Map<string, typeof categoryRows>();
    for (const row of categoryRows) {
      const key = String(row.bookId);
      const list = categoriesByBook.get(key) ?? [];
      list.push(row);
      categoriesByBook.set(key, list);
    }
    for (const book of books) {
      const key = String(book.id);
      book.authors = authorsByBook.get(key) ?? [];
      book.categories = categoriesByBook.get(key) ?? [];
      book.translatedBy = (authorsByBook.get(key) ?? [])
        .filter((author) => author.authorRole === 'translator').map((author) => author.name).join(', ') || null;
    }
  }

  res.json({
    items: books,
    pagination: { page, limit, total: Number(countRows[0]?.total ?? 0), pages: Math.ceil(Number(countRows[0]?.total ?? 0) / limit) }
  });
}));

router.get('/books/:slug', asyncHandler(async (req, res) => {
  const [rows] = await pool.execute<(RowDataPacket & Record<string, unknown>)[]>(
    `SELECT b.id, b.title, b.subtitle, b.slug, b.description, b.isbn13,
      b.language_code AS "languageCode", b.format, b.edition, b.page_count AS "pageCount",
      b.publication_date AS "publicationDate", YEAR(b.publication_date) AS "publicationYear",
      b.cover_image_url AS "coverImageUrl",
      b.price_paise AS "pricePaise", b.mrp_paise AS "mrpPaise",
      p.id AS "publisherId", p.name AS "publisherName", p.slug AS "publisherSlug",
      COALESCE(i.quantity_on_hand - i.quantity_reserved, 0) AS "availableQuantity"
     FROM books b
     LEFT JOIN publishers p ON p.id = b.publisher_id
     LEFT JOIN inventory i ON i.book_id = b.id
     WHERE b.slug = ? AND b.status = 'active' LIMIT 1`,
    [req.params.slug]
  );
  const book = rows[0];
  if (!book) throw new HttpError(404, 'Book not found', 'NOT_FOUND');
  const [authors] = await pool.execute<(RowDataPacket & {
    id: string; name: string; slug: string; authorRole: string;
  })[]>(
    `SELECT a.id, a.name, a.slug, ba.author_role AS "authorRole"
     FROM book_authors ba JOIN authors a ON a.id = ba.author_id
     WHERE ba.book_id = ? ORDER BY ba.sort_order, a.name`,
    [book.id]
  );
  const [categories] = await pool.execute<(RowDataPacket & { id: string; name: string; slug: string; parentId: number | null })[]>(
    `SELECT c.id, c.name, c.slug, c.parent_id AS "parentId" FROM book_categories bc
     JOIN categories c ON c.id = bc.category_id
     WHERE bc.book_id = ? AND c.is_active = TRUE ORDER BY c.sort_order, c.name`,
    [book.id]
  );
  res.json({
    ...book,
    authors,
    translatedBy: authors.filter((author) => author.authorRole === 'translator').map((author) => author.name).join(', ') || null,
    categories
  });
}));

router.get('/publishers', asyncHandler(async (_req, res) => {
  const [publishers] = await pool.execute<RowDataPacket[]>(
    `SELECT p.id, p.name, p.slug, p.description, p.logo_url AS "logoUrl",
      COUNT(b.id) AS "bookCount"
     FROM publishers p LEFT JOIN books b ON b.publisher_id = p.id AND b.status = 'active'
     WHERE p.status = 'active'
     GROUP BY p.id ORDER BY p.name`
  );
  res.json({ items: publishers });
}));

router.get('/publishers/:slug', asyncHandler(async (req, res) => {
  const [rows] = await pool.execute<(RowDataPacket & Record<string, unknown>)[]>(
    `SELECT id, name, slug, description, logo_url AS "logoUrl", website_url AS "websiteUrl"
     FROM publishers WHERE slug = ? AND status = 'active' LIMIT 1`,
    [req.params.slug]
  );
  const publisher = rows[0];
  if (!publisher) throw new HttpError(404, 'Publisher not found', 'NOT_FOUND');
  res.json(publisher);
}));

router.get('/publishers/:slug/books', asyncHandler(async (req, res) => {
  const page = parsePositiveInt(req.query.page, 1, 100000);
  const limit = parsePositiveInt(req.query.limit, 24, 100);
  const [publishers] = await pool.execute<(RowDataPacket & { id: string; name: string; slug: string })[]>(
    "SELECT id, name, slug FROM publishers WHERE slug = ? AND status = 'active' LIMIT 1",
    [req.params.slug]
  );
  const publisher = publishers[0];
  if (!publisher) throw new HttpError(404, 'Publisher not found', 'NOT_FOUND');
  const [books] = await pool.execute<RowDataPacket[]>(
    `SELECT b.id, b.title, b.subtitle, b.slug, b.isbn13, b.language_code AS "languageCode",
      b.cover_image_url AS "coverImageUrl", b.price_paise AS "pricePaise", b.mrp_paise AS "mrpPaise",
      ? AS "publisherName",
      COALESCE(i.quantity_on_hand - i.quantity_reserved, 0) AS "availableQuantity"
     FROM books b
     LEFT JOIN inventory i ON i.book_id = b.id
     WHERE b.publisher_id = ? AND b.status = 'active'
     ORDER BY b.created_at DESC LIMIT ? OFFSET ?`,
    [publisher.name, publisher.id, limit, (page - 1) * limit]
  );
  res.json({ publisher, items: books, pagination: { page, limit } });
}));

router.get('/authors', asyncHandler(async (_req, res) => {
  const [authors] = await pool.execute<RowDataPacket[]>(
    `SELECT a.id, a.name, a.slug, a.biography,
      COUNT(DISTINCT CASE WHEN b.status = 'active' THEN ba.book_id END) AS "bookCount"
     FROM authors a LEFT JOIN book_authors ba ON ba.author_id = a.id
     LEFT JOIN books b ON b.id = ba.book_id AND b.status = 'active'
     GROUP BY a.id ORDER BY a.name LIMIT 500`
  );
  res.json({ items: authors });
}));

router.get('/authors/:slug', asyncHandler(async (req, res) => {
  const [authors] = await pool.execute<(RowDataPacket & { id: string; name: string; slug: string; biography: string | null })[]>(
    'SELECT id, name, slug, biography FROM authors WHERE slug = ? LIMIT 1',
    [req.params.slug]
  );
  const author = authors[0];
  if (!author) throw new HttpError(404, 'Author not found', 'NOT_FOUND');
  const [books] = await pool.execute<RowDataPacket[]>(
    `SELECT b.id, b.title, b.subtitle, b.slug, b.isbn13, b.language_code AS "languageCode",
      b.cover_image_url AS "coverImageUrl", b.price_paise AS "pricePaise", b.mrp_paise AS "mrpPaise",
      ba.author_role AS "authorRole",
      COALESCE(i.quantity_on_hand - i.quantity_reserved, 0) AS "availableQuantity"
     FROM book_authors ba JOIN books b ON b.id = ba.book_id
     LEFT JOIN inventory i ON i.book_id = b.id
     WHERE ba.author_id = ? AND b.status = 'active'
     ORDER BY b.created_at DESC LIMIT 100`,
    [author.id]
  );
  res.json({ ...author, books });
}));

router.get('/categories', asyncHandler(async (_req, res) => {
  const [categories] = await pool.execute<RowDataPacket[]>(
    `SELECT c.id, c.parent_id AS "parentId", c.name, c.slug, c.description,
      c.sort_order AS "sortOrder", COUNT(DISTINCT b.id) AS "bookCount"
     FROM categories c
     JOIN book_categories bc ON bc.category_id = c.id
     JOIN books b ON b.id = bc.book_id AND b.status = 'active'
     WHERE c.is_active = TRUE
     GROUP BY c.id ORDER BY c.sort_order, c.name`
  );
  res.json({ items: categories });
}));

router.get('/categories/:slug/books', asyncHandler(async (req, res) => {
  const page = parsePositiveInt(req.query.page, 1, 100000);
  const limit = parsePositiveInt(req.query.limit, 24, 100);
  const [rows] = await pool.execute<(RowDataPacket & { id: string; name: string; slug: string })[]>(
    'SELECT id, name, slug FROM categories WHERE slug = ? AND is_active = TRUE LIMIT 1',
    [req.params.slug]
  );
  if (!rows[0]) throw new HttpError(404, 'Category not found', 'NOT_FOUND');
  const [books] = await pool.execute<RowDataPacket[]>(
    `SELECT b.id, b.title, b.subtitle, b.slug, b.isbn13, b.language_code AS "languageCode",
      b.cover_image_url AS "coverImageUrl", b.price_paise AS "pricePaise", b.mrp_paise AS "mrpPaise",
      COALESCE(i.quantity_on_hand - i.quantity_reserved, 0) AS "availableQuantity"
     FROM books b JOIN book_categories bc ON bc.book_id = b.id
     LEFT JOIN inventory i ON i.book_id = b.id
     WHERE bc.category_id = ? AND b.status = 'active'
     ORDER BY b.created_at DESC LIMIT ? OFFSET ?`,
    [rows[0].id, limit, (page - 1) * limit]
  );
  res.json({ category: rows[0], items: books, pagination: { page, limit } });
}));

router.get('/hero-slides', asyncHandler(async (_req, res) => {
  const items = await listHeroSlides(pool, { activeOnly: true });
  res.json({ items, maxSlides: MAX_HERO_SLIDES });
}));

export default router;
