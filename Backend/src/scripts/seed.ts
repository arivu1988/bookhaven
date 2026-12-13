import bcrypt from 'bcryptjs';
import { pool, type PoolConnection, type ResultSetHeader } from '../db/pool';

const testPassword = 'Test@123456789';

async function insertOne(
  connection: PoolConnection,
  sql: string,
  values: Array<string | number | boolean | null | Date>
): Promise<number> {
  const [result] = await connection.execute<ResultSetHeader>(sql, values);
  return Number(result.insertId);
}

async function seed(): Promise<void> {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    for (const table of [
      'audit_logs', 'order_status_history', 'shipments', 'reviews',
      'coupon_redemptions', 'payments', 'order_items', 'orders',
      'wishlists', 'cart_items', 'carts', 'inventory',
      'book_categories', 'book_authors', 'hero_showcase_slides',
      'addresses', 'books', 'categories', 'authors', 'publishers',
      'coupons', 'users'
    ]) {
      await connection.execute(`DELETE FROM ${table}`);
    }

    const passwordHash = await bcrypt.hash(testPassword, 12);
    const adminId = await insertOne(
      connection,
      `INSERT INTO users (email, phone, password_hash, full_name, role, status)
       VALUES (?, NULL, ?, 'BookHaven Admin', 'admin', 'active') RETURNING id`,
      ['admin@bookhaven.local', passwordHash]
    );

    const customerIds: number[] = [];
    for (let index = 1; index <= 10; index += 1) {
      const customerId = await insertOne(
        connection,
        `INSERT INTO users (email, phone, password_hash, full_name, role, status)
         VALUES (?, ?, ?, ?, 'customer', 'active') RETURNING id`,
        [
          `customer${index}@bookhaven.local`,
          `90000000${String(index).padStart(2, '0')}`,
          passwordHash,
          `BookHaven Customer ${index}`
        ]
      );
      customerIds.push(customerId);
      await insertOne(
        connection,
        `INSERT INTO addresses
         (user_id, recipient_name, phone, address_line1, address_line2, locality,
          city, state, postal_code, country_code, is_default)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'IN', TRUE) RETURNING id`,
        [
          customerId,
          `Customer ${index}`,
          `90000000${String(index).padStart(2, '0')}`,
          `${index} Temple Road`,
          index % 2 === 0 ? 'Near Main Market' : null,
          'Central',
          index % 2 === 0 ? 'Chennai' : 'Madurai',
          'Tamil Nadu',
          `600${String(index).padStart(3, '0')}`
        ]
      );
    }

    const publisherData = [
      ['Kalaignan Publications', 'kalaignan-publications', 'Tamil literary and educational books'],
      ['Kizhakku Pathippagam', 'kizhakku-pathippagam', 'Tamil fiction and non-fiction'],
      ['New Horizon Media', 'new-horizon-media', 'Popular Tamil novels and biographies'],
      ['Sandhya Publications', 'sandhya-publications', 'Tamil poetry and classic fiction'],
      ['Uyirmmai Publications', 'uyirmmai-publications', 'Literary Tamil books'],
      ['Vikatan Publications', 'vikatan-publications', 'Magazines and popular titles'],
      ['Emerald Publishers', 'emerald-publishers', 'Children and education books'],
      ['Kalachuvadu Publications', 'kalachuvadu-publications', 'Tamil essays and novels'],
      ['Nila Publications', 'nila-publications', 'Contemporary fiction'],
      ['Tamilchudar Publications', 'tamilchudar-publications', 'Tamil culture and history']
    ];
    const publisherIds: number[] = [];
    for (const [name, slug, description] of publisherData) {
      publisherIds.push(await insertOne(
        connection,
        `INSERT INTO publishers (name, slug, description, status)
         VALUES (?, ?, ?, 'active') RETURNING id`,
        [name, slug, description]
      ));
    }

    const authorNames = [
      'Akilan', 'Jayakanthan', 'Kalki Krishnamurthy', 'S. Ramakrishnan',
      'Su. Venkatesan', 'Sujatha', 'Charu Nivedita', 'Indumathi',
      'Ashokamitran', 'Ponneelan'
    ];
    const authorIds: number[] = [];
    for (let index = 0; index < authorNames.length; index += 1) {
      const name = authorNames[index];
      const slug = name.toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      authorIds.push(await insertOne(
        connection,
        `INSERT INTO authors (name, slug, biography)
         VALUES (?, ?, ?) RETURNING id`,
        [name, slug, `A celebrated Tamil author represented in the BookHaven sample catalog: ${name}.`]
      ));
    }

    const categoryNames = [
      'Tamil Fiction', 'Tamil Poetry', 'History', 'Biography',
      'Children', 'Philosophy', 'Science', 'Romance',
      'Short Stories', 'Self Development'
    ];
    const categoryIds: number[] = [];
    for (let index = 0; index < categoryNames.length; index += 1) {
      const name = categoryNames[index];
      categoryIds.push(await insertOne(
        connection,
        `INSERT INTO categories (name, slug, description, sort_order, is_active)
         VALUES (?, ?, ?, ?, TRUE) RETURNING id`,
        [
          name,
          name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
          `Books covering ${name.toLowerCase()} in Tamil and English.`,
          index
        ]
      ));
    }

    const bookTitles: Array<[string, string, string, 'paperback' | 'hardcover', number, number]> = [
      ['The Tamil Sea', 'the-tamil-sea', 'ta', 'paperback', 29900, 35000],
      ['நிழல்களின் ஊர்வலம்', 'nizhalgalin-oorvalam', 'ta', 'paperback', 34900, 39900],
      ['வானம் பேசும் கதைகள்', 'vanam-pesum-kathaigal', 'ta', 'hardcover', 45900, 49900],
      ['The River of Letters', 'the-river-of-letters', 'en', 'paperback', 27900, 32000],
      ['Tamil Short Stories', 'tamil-short-stories', 'ta', 'paperback', 19900, 24000],
      ['Poems of Dawn', 'poems-of-dawn', 'en', 'hardcover', 38900, 42500],
      ['காலச்சுவடு', 'kalachuvadu', 'ta', 'paperback', 32900, 37500],
      ['Children of the Temple', 'children-of-the-temple', 'en', 'paperback', 24900, 29900],
      ['The Silent Historian', 'the-silent-historian', 'en', 'hardcover', 54900, 59900],
      ['வாழ்வு ஒரு பயணம்', 'vaazhvu-oru-payalam', 'ta', 'paperback', 21900, 26000]
    ];
    const bookIds: number[] = [];
    for (let index = 0; index < bookTitles.length; index += 1) {
      const [title, slug, language, format, price, mrp] = bookTitles[index];
      const isbn = `978123456${String(index + 1).padStart(4, '0')}`;
      const bookId = await insertOne(
        connection,
        `INSERT INTO books
         (publisher_id, title, subtitle, slug, description, isbn13, language_code,
          format, edition, page_count, publication_date, cover_image_url,
          price_paise, mrp_paise, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, '1st Edition', ?, '2026-01-15',
          ?, ?, ?, 'active') RETURNING id`,
        [
          publisherIds[index],
          title,
          `A complete BookHaven sample title ${index + 1}`,
          slug,
          `This is sample Tamil bookstore data for testing catalog, search, cart, checkout and order APIs: ${title}.`,
          isbn,
          language,
          format,
          180 + index * 20,
          `https://placehold.co/600x900/e8dcc4/3d2914?text=${encodeURIComponent(title.slice(0, 20))}`,
          price,
          mrp
        ]
      );
      bookIds.push(bookId);
      await insertOne(
        connection,
        `INSERT INTO inventory (book_id, quantity_on_hand, quantity_reserved)
         VALUES (?, ?, 0)`,
        [bookId, 25 + index * 5]
      );
      await insertOne(
        connection,
        `INSERT INTO book_authors (book_id, author_id, author_role, sort_order)
         VALUES (?, ?, 'author', 0)`,
        [bookId, authorIds[index]]
      );
      await insertOne(
        connection,
        `INSERT INTO book_categories (book_id, category_id)
         VALUES (?, ?)`,
        [bookId, categoryIds[index]]
      );
    }

    await insertOne(
      connection,
      `INSERT INTO coupons
       (code, discount_type, discount_value, minimum_order_paise, maximum_discount_paise,
        usage_limit, used_count, is_active)
       VALUES ('WELCOME10', 'percent', 10, 50000, 10000, 100, 0, TRUE) RETURNING id`,
      []
    );
    await insertOne(
      connection,
      `INSERT INTO coupons
       (code, discount_type, discount_value, minimum_order_paise, maximum_discount_paise,
        usage_limit, used_count, is_active)
       VALUES ('FLAT100', 'fixed', 10000, 100000, 10000, 50, 0, TRUE) RETURNING id`,
      []
    );
    await insertOne(
      connection,
      `INSERT INTO coupons
       (code, discount_type, discount_value, minimum_order_paise,
        usage_limit, used_count, is_active)
       VALUES ('TEST25', 'fixed', 2500, 25000, 20, 0, TRUE) RETURNING id`,
      []
    );

    for (let index = 0; index < 10; index += 1) {
      await insertOne(
        connection,
        `INSERT INTO wishlists (user_id, book_id) VALUES (?, ?)`,
        [customerIds[index], bookIds[(index + 2) % 10]]
      );
      await insertOne(
        connection,
        `INSERT INTO reviews (user_id, book_id, rating, title, body, status)
         VALUES (?, ?, ?, ?, ?, 'approved') RETURNING id`,
        [
          customerIds[index],
          bookIds[index],
          3 + (index % 3),
          `Sample review ${index + 1}`,
          `This is a sample approved review used to test Tamil bookstore review APIs.`,
          // Status is supplied above
        ]
      );
    }

    for (let index = 0; index < 5; index += 1) {
      const cartId = await insertOne(
        connection,
        `INSERT INTO carts (user_id, status) VALUES (?, 'active') RETURNING id`,
        [customerIds[index]]
      );
      await insertOne(
        connection,
        `INSERT INTO cart_items (cart_id, book_id, quantity) VALUES (?, ?, ?)`,
        [cartId, bookIds[index], index + 1]
      );
      await insertOne(
        connection,
        `INSERT INTO cart_items (cart_id, book_id, quantity) VALUES (?, ?, 1)`,
        [cartId, bookIds[(index + 5) % 10]]
      );
    }

    for (let index = 0; index < 3; index += 1) {
      const subtotal = Number([29900, 34900, 45900][index]);
      const status = index === 0 ? 'confirmed' : index === 1 ? 'shipped' : 'delivered';
      const orderNumber = `BH-SEED-${String(index + 1).padStart(4, '0')}`;
      const orderId = await insertOne(
        connection,
        `INSERT INTO orders
         (order_number, user_id, status, currency, subtotal_paise, shipping_paise,
          discount_paise, tax_paise, total_paise, shipping_recipient_name,
          shipping_phone, shipping_address_line1, shipping_address_line2,
          shipping_locality, shipping_city, shipping_state, shipping_postal_code,
          shipping_country_code, placed_at)
         VALUES (?, ?, ?, 'INR', ?, 0, 0, 0, ?, 'Customer 1', '9000000001',
          '1 Temple Road', NULL, 'Central', 'Chennai', 'Tamil Nadu', '600001', 'IN',
          CURRENT_TIMESTAMP(3)) RETURNING id`,
        [orderNumber, customerIds[index], status, subtotal, subtotal]
      );
      await insertOne(
        connection,
        `INSERT INTO order_items
         (order_id, book_id, title_snapshot, isbn13_snapshot, unit_price_paise,
          quantity, line_total_paise)
         VALUES (?, ?, ?, ?, ?, 1, ?) RETURNING id`,
        [orderId, bookIds[index], bookTitles[index][0], `978123456${String(index + 1).padStart(4, '0')}`, subtotal, subtotal]
      );
      await insertOne(
        connection,
        `INSERT INTO payments
         (order_id, provider, status, amount_paise, currency, paid_at)
         VALUES (?, 'cod', 'succeeded', ?, 'INR', CURRENT_TIMESTAMP(3)) RETURNING id`,
        [orderId, subtotal]
      );
      await insertOne(
        connection,
        `INSERT INTO order_status_history
         (order_id, from_status, to_status, changed_by_user_id)
         VALUES (?, NULL, ?, ?) RETURNING id`,
        [orderId, status, adminId]
      );
      if (status === 'shipped' || status === 'delivered') {
        await insertOne(
          connection,
          `INSERT INTO shipments
           (order_id, carrier, tracking_number, tracking_url, status, shipped_at, delivered_at)
           VALUES (?, 'Test Courier', ?, NULL, ?, CURRENT_TIMESTAMP(3),
             ${status === 'delivered' ? 'CURRENT_TIMESTAMP(3)' : 'NULL'}) RETURNING id`,
          [orderId, `BH-TRACK-${index + 1}`, status]
        );
      }
    }

    await connection.commit();
    console.log('Seeded:');
    console.log('- 1 admin and 10 customers');
    console.log('- 10 publishers, 10 authors, 10 categories');
    console.log('- 10 books with inventory and relationships');
    console.log('- 10 addresses, 5 carts, 10 wishlists');
    console.log('- 10 approved reviews and 3 coupons');
    console.log('- 3 sample orders with payments and shipment records');
    console.log('');
    console.log(`Customer password: ${testPassword}`);
    console.log(`Admin password: ${testPassword}`);
    console.log('Admin login: admin@bookhaven.local');
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
    await pool.end();
  }
}

seed().catch((error: unknown) => {
  console.error('Database seed failed:', error);
  process.exitCode = 1;
});
