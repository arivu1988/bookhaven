-- DEMO DATA ONLY. Run once against an empty/test database, never on a live store.
-- Adds five rows to each of the 22 application tables and does not delete data.
-- Sample users are disabled and cannot log in.

START TRANSACTION;

INSERT INTO users
  (id, email, phone, password_hash, full_name, role, status)
VALUES
  (910001, 'sample.customer1@example.invalid', '8000000001', '$2a$10$m6wfMEo6a1Zg6ytdLPKXEOMFgi7MRJF0eQwx/7.KoUxBbgcY9gF7.', 'Sample Customer 1', 'customer', 'disabled'),
  (910002, 'sample.customer2@example.invalid', '8000000002', '$2a$10$m6wfMEo6a1Zg6ytdLPKXEOMFgi7MRJF0eQwx/7.KoUxBbgcY9gF7.', 'Sample Customer 2', 'customer', 'disabled'),
  (910003, 'sample.customer3@example.invalid', '8000000003', '$2a$10$m6wfMEo6a1Zg6ytdLPKXEOMFgi7MRJF0eQwx/7.KoUxBbgcY9gF7.', 'Sample Customer 3', 'customer', 'disabled'),
  (910004, 'sample.customer4@example.invalid', '8000000004', '$2a$10$m6wfMEo6a1Zg6ytdLPKXEOMFgi7MRJF0eQwx/7.KoUxBbgcY9gF7.', 'Sample Customer 4', 'customer', 'disabled'),
  (910005, 'sample.customer5@example.invalid', '8000000005', '$2a$10$m6wfMEo6a1Zg6ytdLPKXEOMFgi7MRJF0eQwx/7.KoUxBbgcY9gF7.', 'Sample Customer 5', 'customer', 'disabled');

INSERT INTO publishers (id, name, slug, description, status)
VALUES
  (920001, 'Demo Tamil Press', 'demo-tamil-press', 'Sample publisher record.', 'active'),
  (920002, 'Demo World Books', 'demo-world-books', 'Sample publisher record.', 'active'),
  (920003, 'Demo Learning House', 'demo-learning-house', 'Sample publisher record.', 'active'),
  (920004, 'Demo Heritage Press', 'demo-heritage-press', 'Sample publisher record.', 'active'),
  (920005, 'Demo Story House', 'demo-story-house', 'Sample publisher record.', 'active');

INSERT INTO authors (id, name, slug, biography)
VALUES
  (930001, 'Demo Author One', 'demo-author-one', 'Sample author for testing only.'),
  (930002, 'Demo Author Two', 'demo-author-two', 'Sample author for testing only.'),
  (930003, 'Demo Author Three', 'demo-author-three', 'Sample author for testing only.'),
  (930004, 'Demo Author Four', 'demo-author-four', 'Sample author for testing only.'),
  (930005, 'Demo Author Five', 'demo-author-five', 'Sample author for testing only.');

INSERT INTO categories (id, parent_id, name, slug, description, sort_order, is_active)
VALUES
  (940001, NULL, 'Demo Tamil Fiction', 'demo-tamil-fiction', 'Sample category.', 1, TRUE),
  (940002, NULL, 'Demo Poetry', 'demo-poetry', 'Sample category.', 2, TRUE),
  (940003, NULL, 'Demo History', 'demo-history', 'Sample category.', 3, TRUE),
  (940004, NULL, 'Demo Children Books', 'demo-children-books', 'Sample category.', 4, TRUE),
  (940005, NULL, 'Demo Philosophy', 'demo-philosophy', 'Sample category.', 5, TRUE);

INSERT INTO books
  (id, publisher_id, title, subtitle, slug, description, isbn13, language_code,
   format, edition, page_count, publication_date, cover_image_url,
   price_paise, mrp_paise, status)
VALUES
  (950001, 920001, 'The Sample River', 'A demo novel', 'demo-the-sample-river', 'Sample catalog data for testing only.', '9990000000001', 'en', 'paperback', '1st Edition', 180, '2025-01-15', 'https://placehold.co/600x900?text=Sample+River', 29900, 34900, 'active'),
  (950002, 920002, 'Letters at Dawn', 'A demo collection', 'demo-letters-at-dawn', 'Sample catalog data for testing only.', '9990000000002', 'en', 'hardcover', '1st Edition', 220, '2025-02-15', 'https://placehold.co/600x900?text=Letters+Dawn', 34900, 39900, 'active'),
  (950003, 920003, 'Little Star Stories', 'A demo children book', 'demo-little-star-stories', 'Sample catalog data for testing only.', '9990000000003', 'en', 'paperback', '1st Edition', 120, '2025-03-15', 'https://placehold.co/600x900?text=Star+Stories', 45900, 49900, 'active'),
  (950004, 920004, 'A Map of Old Cities', 'A demo history title', 'demo-map-of-old-cities', 'Sample catalog data for testing only.', '9990000000004', 'en', 'hardcover', '1st Edition', 260, '2025-04-15', 'https://placehold.co/600x900?text=Old+Cities', 27900, 32900, 'active'),
  (950005, 920005, 'Quiet Questions', 'A demo philosophy title', 'demo-quiet-questions', 'Sample catalog data for testing only.', '9990000000005', 'en', 'paperback', '1st Edition', 150, '2025-05-15', 'https://placehold.co/600x900?text=Quiet+Questions', 19900, 24900, 'active');

INSERT INTO inventory (book_id, quantity_on_hand, quantity_reserved)
VALUES
  (950001, 25, 0),
  (950002, 20, 0),
  (950003, 30, 0),
  (950004, 15, 0),
  (950005, 18, 0);

INSERT INTO book_authors (book_id, author_id, author_role, sort_order)
VALUES
  (950001, 930001, 'author', 0),
  (950002, 930002, 'author', 0),
  (950003, 930003, 'author', 0),
  (950004, 930004, 'author', 0),
  (950005, 930005, 'author', 0);

INSERT INTO book_categories (book_id, category_id)
VALUES
  (950001, 940001),
  (950002, 940002),
  (950003, 940004),
  (950004, 940003),
  (950005, 940005);

INSERT INTO addresses
  (id, user_id, recipient_name, phone, address_line1, locality, city, state, postal_code, country_code, is_default)
VALUES
  (980001, 910001, 'Sample Customer 1', '8000000001', '1 Sample Street', 'Central', 'Chennai', 'Tamil Nadu', '600001', 'IN', TRUE),
  (980002, 910002, 'Sample Customer 2', '8000000002', '2 Sample Street', 'Central', 'Chennai', 'Tamil Nadu', '600002', 'IN', TRUE),
  (980003, 910003, 'Sample Customer 3', '8000000003', '3 Sample Street', 'Central', 'Madurai', 'Tamil Nadu', '625001', 'IN', TRUE),
  (980004, 910004, 'Sample Customer 4', '8000000004', '4 Sample Street', 'Central', 'Coimbatore', 'Tamil Nadu', '641001', 'IN', TRUE),
  (980005, 910005, 'Sample Customer 5', '8000000005', '5 Sample Street', 'Central', 'Trichy', 'Tamil Nadu', '620001', 'IN', TRUE);

INSERT INTO coupons
  (id, code, discount_type, discount_value, minimum_order_paise, maximum_discount_paise, usage_limit, used_count, is_active)
VALUES
  (990001, 'DEMO10', 'percent', 10, 0, 50000, 50, 1, TRUE),
  (990002, 'DEMO200', 'fixed', 20000, 0, 20000, 50, 1, TRUE),
  (990003, 'DEMO5', 'percent', 5, 0, 50000, 50, 1, TRUE),
  (990004, 'DEMO100', 'fixed', 10000, 0, 10000, 50, 1, TRUE),
  (990005, 'DEMO15', 'percent', 15, 0, 50000, 50, 1, TRUE);

INSERT INTO carts (id, user_id, status)
VALUES
  (960001, 910001, 'active'),
  (960002, 910002, 'active'),
  (960003, 910003, 'active'),
  (960004, 910004, 'active'),
  (960005, 910005, 'active');

INSERT INTO cart_items (cart_id, book_id, quantity)
VALUES
  (960001, 950001, 1),
  (960002, 950002, 2),
  (960003, 950003, 1),
  (960004, 950004, 3),
  (960005, 950005, 1);

INSERT INTO wishlists (user_id, book_id)
VALUES
  (910001, 950002),
  (910002, 950003),
  (910003, 950004),
  (910004, 950005),
  (910005, 950001);

INSERT INTO orders
  (id, order_number, user_id, coupon_id, status, currency, subtotal_paise, shipping_paise,
   discount_paise, tax_paise, total_paise, shipping_recipient_name, shipping_phone,
   shipping_address_line1, shipping_locality, shipping_city, shipping_state,
   shipping_postal_code, shipping_country_code, placed_at)
VALUES
  (970001, 'BH-DEMO-0001', 910001, 990001, 'confirmed', 'INR', 29900, 0, 2990, 0, 26910, 'Sample Customer 1', '8000000001', '1 Sample Street', 'Central', 'Chennai', 'Tamil Nadu', '600001', 'IN', CURRENT_TIMESTAMP(3)),
  (970002, 'BH-DEMO-0002', 910002, 990002, 'processing', 'INR', 34900, 0, 20000, 0, 14900, 'Sample Customer 2', '8000000002', '2 Sample Street', 'Central', 'Chennai', 'Tamil Nadu', '600002', 'IN', CURRENT_TIMESTAMP(3)),
  (970003, 'BH-DEMO-0003', 910003, 990003, 'shipped', 'INR', 45900, 0, 2295, 0, 43605, 'Sample Customer 3', '8000000003', '3 Sample Street', 'Central', 'Madurai', 'Tamil Nadu', '625001', 'IN', CURRENT_TIMESTAMP(3)),
  (970004, 'BH-DEMO-0004', 910004, 990004, 'delivered', 'INR', 27900, 0, 10000, 0, 17900, 'Sample Customer 4', '8000000004', '4 Sample Street', 'Central', 'Coimbatore', 'Tamil Nadu', '641001', 'IN', CURRENT_TIMESTAMP(3)),
  (970005, 'BH-DEMO-0005', 910005, 990005, 'confirmed', 'INR', 19900, 0, 2985, 0, 16915, 'Sample Customer 5', '8000000005', '5 Sample Street', 'Central', 'Trichy', 'Tamil Nadu', '620001', 'IN', CURRENT_TIMESTAMP(3));

INSERT INTO order_items
  (id, order_id, book_id, title_snapshot, isbn13_snapshot, unit_price_paise, quantity, line_total_paise)
VALUES
  (1000001, 970001, 950001, 'The Sample River', '9990000000001', 29900, 1, 29900),
  (1000002, 970002, 950002, 'Letters at Dawn', '9990000000002', 34900, 1, 34900),
  (1000003, 970003, 950003, 'Little Star Stories', '9990000000003', 45900, 1, 45900),
  (1000004, 970004, 950004, 'A Map of Old Cities', '9990000000004', 27900, 1, 27900),
  (1000005, 970005, 950005, 'Quiet Questions', '9990000000005', 19900, 1, 19900);

INSERT INTO payments (id, order_id, provider, status, amount_paise, currency, paid_at)
VALUES
  (1010001, 970001, 'cod', 'pending', 26910, 'INR', NULL),
  (1010002, 970002, 'cod', 'pending', 14900, 'INR', NULL),
  (1010003, 970003, 'cod', 'succeeded', 43605, 'INR', CURRENT_TIMESTAMP(3)),
  (1010004, 970004, 'cod', 'succeeded', 17900, 'INR', CURRENT_TIMESTAMP(3)),
  (1010005, 970005, 'cod', 'pending', 16915, 'INR', NULL);

INSERT INTO coupon_redemptions
  (id, coupon_id, order_id, user_id, discount_paise)
VALUES
  (1020001, 990001, 970001, 910001, 2990),
  (1020002, 990002, 970002, 910002, 20000),
  (1020003, 990003, 970003, 910003, 2295),
  (1020004, 990004, 970004, 910004, 10000),
  (1020005, 990005, 970005, 910005, 2985);

INSERT INTO order_status_history
  (id, order_id, from_status, to_status, changed_by_user_id, note)
VALUES
  (1060001, 970001, NULL, 'confirmed', NULL, 'Demo sample record.'),
  (1060002, 970002, NULL, 'processing', NULL, 'Demo sample record.'),
  (1060003, 970003, NULL, 'shipped', NULL, 'Demo sample record.'),
  (1060004, 970004, NULL, 'delivered', NULL, 'Demo sample record.'),
  (1060005, 970005, NULL, 'confirmed', NULL, 'Demo sample record.');

INSERT INTO shipments
  (id, order_id, carrier, tracking_number, tracking_url, status, shipped_at, delivered_at)
VALUES
  (1050001, 970001, 'Demo Carrier', 'DEMO-TRACK-0001', NULL, 'pending', NULL, NULL),
  (1050002, 970002, 'Demo Carrier', 'DEMO-TRACK-0002', NULL, 'label_created', NULL, NULL),
  (1050003, 970003, 'Demo Carrier', 'DEMO-TRACK-0003', NULL, 'shipped', CURRENT_TIMESTAMP(3), NULL),
  (1050004, 970004, 'Demo Carrier', 'DEMO-TRACK-0004', NULL, 'delivered', CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)),
  (1050005, 970005, 'Demo Carrier', 'DEMO-TRACK-0005', NULL, 'exception', CURRENT_TIMESTAMP(3), NULL);

INSERT INTO reviews (id, user_id, book_id, rating, title, body, status)
VALUES
  (1040001, 910001, 950001, 5, 'Demo review 1', 'Sample review data only.', 'approved'),
  (1040002, 910002, 950002, 4, 'Demo review 2', 'Sample review data only.', 'approved'),
  (1040003, 910003, 950003, 5, 'Demo review 3', 'Sample review data only.', 'approved'),
  (1040004, 910004, 950004, 4, 'Demo review 4', 'Sample review data only.', 'approved'),
  (1040005, 910005, 950005, 3, 'Demo review 5', 'Sample review data only.', 'approved');

INSERT INTO audit_logs
  (id, actor_user_id, http_method, action_path, response_status)
VALUES
  (1070001, NULL, 'POST', '/demo/sample-1', 200),
  (1070002, NULL, 'POST', '/demo/sample-2', 200),
  (1070003, NULL, 'PATCH', '/demo/sample-3', 200),
  (1070004, NULL, 'PATCH', '/demo/sample-4', 200),
  (1070005, NULL, 'DELETE', '/demo/sample-5', 200);

INSERT INTO hero_showcase_slides
  (id, book_id, heading, subheading, description, cta_label, theme, sort_order)
VALUES
  (1030001, 950001, 'Demo Story One', 'SAMPLE SHOWCASE', 'Demo-only hero slide.', 'Explore', 'chola', 1),
  (1030002, 950002, 'Demo Story Two', 'SAMPLE SHOWCASE', 'Demo-only hero slide.', 'Explore', 'world', 2),
  (1030003, 950003, 'Demo Story Three', 'SAMPLE SHOWCASE', 'Demo-only hero slide.', 'Explore', 'kids', 3),
  (1030004, 950004, 'Demo Story Four', 'SAMPLE SHOWCASE', 'Demo-only hero slide.', 'Explore', 'chola', 4),
  (1030005, 950005, 'Demo Story Five', 'SAMPLE SHOWCASE', 'Demo-only hero slide.', 'Explore', 'world', 5);

COMMIT;
