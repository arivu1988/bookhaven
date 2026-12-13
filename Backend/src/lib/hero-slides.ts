import { z } from 'zod';
import { pool, type PoolConnection, type RowDataPacket } from '../db/pool';

export const MAX_HERO_SLIDES = 5;
export const HERO_THEMES = ['chola', 'world', 'kids'] as const;

export const heroSlideSchema = z.object({
  bookId: z.number().int().positive('Please select a book from the dropdown'),
  heading: z
    .string()
    .trim()
    .min(2, 'Heading must be at least 2 characters')
    .max(200, 'Heading must not exceed 200 characters'),
  subheading: z
    .string()
    .trim()
    .max(260, 'Subheading must not exceed 260 characters')
    .nullable()
    .optional(),
  description: z
    .string()
    .trim()
    .max(1000, 'Description must not exceed 1000 characters')
    .nullable()
    .optional(),
  ctaLabel: z
    .string()
    .trim()
    .min(1, 'Action button label is required')
    .max(80, 'Action button label must not exceed 80 characters')
    .default('Explore This Book'),
  theme: z.enum(HERO_THEMES, { message: 'Theme must be chola, world, or kids' }).default('chola'),
  sortOrder: z
    .number()
    .int('Order position must be a whole number')
    .min(1, 'Order position must be between 1 and 5')
    .max(MAX_HERO_SLIDES, 'Order position must be between 1 and 5')
    .optional()
});

export interface HeroSlideRecord {
  id: number;
  bookId: number;
  heading: string;
  subheading: string | null;
  description: string | null;
  ctaLabel: string;
  theme: 'chola' | 'world' | 'kids';
  sortOrder: number;
  bookTitle: string;
  bookSubtitle: string | null;
  bookSlug: string;
  bookDescription: string | null;
  bookCoverImageUrl: string | null;
  bookPricePaise: number;
  bookMrpPaise: number | null;
  bookLanguageCode: string;
  bookFormat: string;
  bookEdition: string | null;
  bookAuthor: string | null;
  bookPublisher: string | null;
  availableQuantity: number;
}

type QueryExecutor = Pick<typeof pool, 'execute'> | Pick<PoolConnection, 'execute'>;

export async function listHeroSlides(
  executor: QueryExecutor = pool,
  options: { activeOnly?: boolean; id?: number } = {}
): Promise<HeroSlideRecord[]> {
  const where: string[] = [];
  const params: number[] = [];

  if (options.activeOnly) {
    where.push("b.status = 'active'");
  }
  if (options.id !== undefined) {
    where.push('h.id = ?');
    params.push(options.id);
  }

  const whereClause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const [rows] = await executor.execute<RowDataPacket[]>(
    `SELECT
      h.id,
      h.book_id AS "bookId",
      h.heading,
      h.subheading,
      h.description,
      h.cta_label AS "ctaLabel",
      h.theme,
      h.sort_order AS "sortOrder",
      b.title AS "bookTitle",
      b.subtitle AS "bookSubtitle",
      b.slug AS "bookSlug",
      b.description AS "bookDescription",
      b.cover_image_url AS "bookCoverImageUrl",
      b.price_paise AS "bookPricePaise",
      b.mrp_paise AS "bookMrpPaise",
      b.language_code AS "bookLanguageCode",
      b.format AS "bookFormat",
      b.edition AS "bookEdition",
      auth."authorNames" AS "bookAuthor",
      p.name AS "bookPublisher",
      COALESCE(i.quantity_on_hand - i.quantity_reserved, 0) AS "availableQuantity"
     FROM hero_showcase_slides h
     JOIN books b ON b.id = h.book_id
     LEFT JOIN publishers p ON p.id = b.publisher_id
     LEFT JOIN inventory i ON i.book_id = b.id
     LEFT JOIN (
       SELECT ba.book_id,
         GROUP_CONCAT(a.name ORDER BY ba.sort_order, a.name SEPARATOR ', ') AS "authorNames"
       FROM book_authors ba
       JOIN authors a ON a.id = ba.author_id
       GROUP BY ba.book_id
     ) auth ON auth.book_id = b.id
     ${whereClause}
     ORDER BY h.sort_order ASC, h.id ASC
     LIMIT ?`,
    [...params, MAX_HERO_SLIDES]
  );

  return rows.map((row) => ({
    id: Number(row.id),
    bookId: Number(row.bookId),
    heading: String(row.heading),
    subheading: row.subheading ?? null,
    description: row.description ?? null,
    ctaLabel: String(row.ctaLabel || 'Explore This Book'),
    theme: (row.theme || 'chola') as 'chola' | 'world' | 'kids',
    sortOrder: Number(row.sortOrder),
    bookTitle: String(row.bookTitle),
    bookSubtitle: row.bookSubtitle ?? null,
    bookSlug: String(row.bookSlug),
    bookDescription: row.bookDescription ?? null,
    bookCoverImageUrl: row.bookCoverImageUrl ?? null,
    bookPricePaise: Number(row.bookPricePaise),
    bookMrpPaise: row.bookMrpPaise !== null && row.bookMrpPaise !== undefined ? Number(row.bookMrpPaise) : null,
    bookLanguageCode: String(row.bookLanguageCode),
    bookFormat: String(row.bookFormat),
    bookEdition: row.bookEdition ?? null,
    bookAuthor: row.bookAuthor ?? null,
    bookPublisher: row.bookPublisher ?? null,
    availableQuantity: Number(row.availableQuantity ?? 0)
  }));
}
