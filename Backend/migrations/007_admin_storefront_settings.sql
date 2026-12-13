CREATE TABLE IF NOT EXISTS storefront_settings (
  id TINYINT UNSIGNED NOT NULL,
  store_address VARCHAR(2000) NOT NULL DEFAULT '',
  whatsapp VARCHAR(40) NOT NULL DEFAULT '',
  support_hours VARCHAR(500) NOT NULL DEFAULT '',
  free_shipping_threshold_paise BIGINT UNSIGNED NOT NULL DEFAULT 200000,
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  CONSTRAINT chk_storefront_settings_singleton CHECK (id = 1)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

INSERT INTO storefront_settings (id) VALUES (1)
ON DUPLICATE KEY UPDATE id = VALUES(id);

CREATE TABLE IF NOT EXISTS storefront_shelves (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  shelf_key VARCHAR(80) NOT NULL,
  name VARCHAR(160) NOT NULL,
  description VARCHAR(500) NOT NULL DEFAULT '',
  is_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_storefront_shelves_key (shelf_key),
  KEY ix_storefront_shelves_visible_sort (is_enabled, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

INSERT INTO storefront_shelves (shelf_key, name, description, is_enabled, sort_order) VALUES
  ('new-releases', 'New Releases Shelf', 'Featured books from recent publisher catalogs', TRUE, 1),
  ('picked-for-you', 'Picked for You Shelf', 'Rule-based recommendation carousel', TRUE, 2),
  ('trending-now', 'Trending Now Shelf', 'Books with high reader activity', TRUE, 3),
  ('reader-reviews', 'Reader Community Reviews Shelf', 'Reader review cards on the home page', TRUE, 4)
ON DUPLICATE KEY UPDATE shelf_key = VALUES(shelf_key);
