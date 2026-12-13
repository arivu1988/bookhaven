CREATE TABLE IF NOT EXISTS hero_showcase_slides (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  book_id BIGINT UNSIGNED NOT NULL,
  heading VARCHAR(200) NOT NULL,
  subheading VARCHAR(260) NULL,
  description VARCHAR(1000) NULL,
  cta_label VARCHAR(80) NOT NULL DEFAULT 'Explore This Book',
  theme VARCHAR(24) NOT NULL DEFAULT 'chola',
  sort_order SMALLINT NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_hero_showcase_sort_order (sort_order),
  KEY ix_hero_showcase_book (book_id),
  CONSTRAINT fk_hero_showcase_book FOREIGN KEY (book_id) REFERENCES books (id) ON DELETE CASCADE,
  CONSTRAINT chk_hero_showcase_theme CHECK (theme IN ('chola', 'world', 'kids')),
  CONSTRAINT chk_hero_showcase_sort_order CHECK (sort_order BETWEEN 1 AND 5)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

INSERT INTO hero_showcase_slides
  (book_id, heading, subheading, description, cta_label, theme, sort_order)
SELECT b.id, slide.heading, slide.subheading, slide.description, slide.cta_label, slide.theme, slide.sort_order
FROM books b
JOIN (
  SELECT
    'ponniyin-selvan-volume-1' AS slug,
    'Tamil Literature''s Greatest Saga' AS heading,
    'IMPERIAL CHOLA EPIC · TAMIL CLASSIC' AS subheading,
    'The immortal historical epic of the Chola Dynasty — court intrigue, fearless valor of Vandiyathevan, and imperial majesty across five collector volumes.' AS description,
    'Explore This Book' AS cta_label,
    'chola' AS theme,
    1 AS sort_order
  UNION ALL
  SELECT
    'the-alchemist',
    'World Literature Rediscovered',
    'TRANSCONTINENTAL VOICES · BESTSELLER',
    'A timeless philosophical fable about following your Personal Legend, reading omens across deserts, and discovering the treasure within.',
    'Explore World Classic',
    'world',
    2
  UNION ALL
  SELECT
    'thirukkural-commentary',
    'Timeless Wisdom in Verse',
    'SANGAM HERITAGE · BILINGUAL EDITION',
    'Classic couplets on virtue, wealth, and love rendered with crystal-clear Tamil and English commentary for modern readers.',
    'Read Thirukkural',
    'kids',
    3
) AS slide ON slide.slug = b.slug
WHERE b.status = 'active'
ON DUPLICATE KEY UPDATE sort_order = hero_showcase_slides.sort_order;
