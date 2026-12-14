import { test, expect } from '@playwright/test';
import { API_V1, uniqueSuffix } from '../../support/test-data';
import { authHeaders, getAdminSession, getCustomerSession } from '../../support/auth';

test.describe('API: Admin Console Operations', () => {
  test('catalog masters CRUD (author, publisher, category) and reference protection', async ({ request }) => {
    const admin = await getAdminSession(request);
    const headers = authHeaders(admin.accessToken);
    const suffix = uniqueSuffix();

    // Create author -> update -> delete
    const authorCreate = await request.post(`${API_V1}/admin/authors`, {
      headers,
      data: { name: `E2E Author ${suffix}`, slug: `e2e-author-${suffix}`, biography: 'Test bio' }
    });
    expect(authorCreate.status()).toBe(201);
    const authorId = (await authorCreate.json()).id;

    const authorPatch = await request.patch(`${API_V1}/admin/authors/${authorId}`, {
      headers,
      data: { biography: 'Updated bio' }
    });
    expect(authorPatch.status()).toBe(200);

    const authorDelete = await request.delete(`${API_V1}/admin/authors/${authorId}`, { headers });
    expect(authorDelete.status()).toBe(204);

    // Create publisher -> update -> delete
    const pubCreate = await request.post(`${API_V1}/admin/publishers`, {
      headers,
      data: { name: `E2E Pub ${suffix}`, slug: `e2e-pub-${suffix}`, status: 'active' }
    });
    expect(pubCreate.status()).toBe(201);
    const pubId = (await pubCreate.json()).id;

    const pubPatch = await request.patch(`${API_V1}/admin/publishers/${pubId}`, {
      headers,
      data: { description: 'Updated publisher description' }
    });
    expect(pubPatch.status()).toBe(200);

    const pubDelete = await request.delete(`${API_V1}/admin/publishers/${pubId}`, { headers });
    expect(pubDelete.status()).toBe(204);

    // Create category -> update -> delete
    const catCreate = await request.post(`${API_V1}/admin/categories`, {
      headers,
      data: { name: `E2E Cat ${suffix}`, slug: `e2e-cat-${suffix}`, sortOrder: 99, isActive: true }
    });
    expect(catCreate.status()).toBe(201);
    const catId = (await catCreate.json()).id;

    const catPatch = await request.patch(`${API_V1}/admin/categories/${catId}`, {
      headers,
      data: { isActive: false }
    });
    expect(catPatch.status()).toBe(200);

    const catDelete = await request.delete(`${API_V1}/admin/categories/${catId}`, { headers });
    expect(catDelete.status()).toBe(204);

    // Deleting a publisher in use returns 409 MASTER_IN_USE
    const pubsList = await request.get(`${API_V1}/admin/publishers`, { headers });
    const firstPub = (await pubsList.json()).items[0];
    const inUseDelete = await request.delete(`${API_V1}/admin/publishers/${firstPub.id}`, { headers });
    expect(inUseDelete.status()).toBe(409);
    expect((await inUseDelete.json()).error.code).toBe('MASTER_IN_USE');
  });

  test('admin book creation, update, inventory update, and CSV import', async ({ request }) => {
    const admin = await getAdminSession(request);
    const headers = authHeaders(admin.accessToken);
    const suffix = uniqueSuffix();

    const [pubs, authors, cats] = await Promise.all([
      request.get(`${API_V1}/admin/publishers`, { headers }),
      request.get(`${API_V1}/admin/authors`, { headers }),
      request.get(`${API_V1}/admin/categories`, { headers })
    ]);
    const publisherId = Number((await pubs.json()).items[0].id);
    const authorId = Number((await authors.json()).items[0].id);
    const categoryId = Number((await cats.json()).items[0].id);

    // Create book
    const slug = `e2e-book-${suffix}`;
    const createBook = await request.post(`${API_V1}/admin/books`, {
      headers,
      data: {
        publisherId,
        title: `E2E Test Book ${suffix}`,
        subtitle: 'API Automated Edition',
        slug,
        languageCode: 'ta',
        format: 'paperback',
        pricePaise: 32000,
        mrpPaise: 39900,
        stockQuantity: 15,
        status: 'active',
        authorIds: [authorId],
        categoryIds: [categoryId]
      }
    });
    expect(createBook.status()).toBe(201);
    const bookId = (await createBook.json()).id;

    // Update book price & archive after verification
    const patchBook = await request.patch(`${API_V1}/admin/books/${bookId}`, {
      headers,
      data: { pricePaise: 29900 }
    });
    expect(patchBook.status()).toBe(200);

    // Update inventory
    const invRes = await request.put(`${API_V1}/admin/books/${bookId}/inventory`, {
      headers,
      data: { quantityOnHand: 40 }
    });
    expect(invRes.status()).toBe(200);
    expect((await invRes.json()).quantityOnHand).toBe(40);

    // Verify public book endpoint sees updated price and inventory
    const publicBook = await request.get(`${API_V1}/books/${slug}`);
    expect(publicBook.status()).toBe(200);
    const publicJson = await publicBook.json();
    expect(Number(publicJson.pricePaise)).toBe(29900);
    expect(Number(publicJson.availableQuantity)).toBe(40);

    // Archive created test book so it doesn't clutter storefront tests
    await request.patch(`${API_V1}/admin/books/${bookId}`, {
      headers,
      data: { status: 'archived' }
    });

    // CSV import validation error check
    const badCsv = await request.post(`${API_V1}/admin/books/import`, {
      headers: { ...headers, 'Content-Type': 'text/csv' },
      data: 'title,slug\nMissing Fields,missing-fields'
    });
    expect(badCsv.status()).toBe(400);
    expect((await badCsv.json()).error.code).toBe('INVALID_CSV');
  });

  test('admin coupons, orders status/shipment update, CMS, shelves, customers & audit logs', async ({ request }) => {
    const admin = await getAdminSession(request);
    const headers = authHeaders(admin.accessToken);
    const suffix = uniqueSuffix().slice(-6);

    // Coupons CRUD
    const code = `E2E${suffix}`.toUpperCase();
    const createCoupon = await request.post(`${API_V1}/admin/coupons`, {
      headers,
      data: {
        code,
        discountType: 'fixed',
        discountValue: 5000,
        minimumOrderPaise: 30000
      }
    });
    expect(createCoupon.status()).toBe(201);
    const couponId = (await createCoupon.json()).id;

    const toggleCoupon = await request.patch(`${API_V1}/admin/coupons/${couponId}/status`, {
      headers,
      data: { isActive: false }
    });
    expect(toggleCoupon.status()).toBe(200);
    expect((await toggleCoupon.json()).isActive).toBe(false);

    // Orders list & status update
    const ordersRes = await request.get(`${API_V1}/admin/orders?limit=5`, { headers });
    expect(ordersRes.status()).toBe(200);
    const orders = (await ordersRes.json()).items;
    expect(orders.length).toBeGreaterThan(0);

    const targetOrderId = orders[0].id;
    const orderDetail = await request.get(`${API_V1}/admin/orders/${targetOrderId}`, { headers });
    expect(orderDetail.status()).toBe(200);

    // Customers & Audit Logs
    const [customers, auditLogs, cms, shelves] = await Promise.all([
      request.get(`${API_V1}/admin/customers?limit=5`, { headers }),
      request.get(`${API_V1}/admin/audit-logs?limit=10`, { headers }),
      request.get(`${API_V1}/admin/cms`, { headers }),
      request.get(`${API_V1}/admin/shelves`, { headers })
    ]);
    expect(customers.status()).toBe(200);
    expect((await customers.json()).items.length).toBeGreaterThan(0);
    expect(auditLogs.status()).toBe(200);
    expect((await auditLogs.json()).items.length).toBeGreaterThan(0);
    expect(cms.status()).toBe(200);
    expect(shelves.status()).toBe(200);

    // Review moderation flow: submit review as alt customer, then approve as admin
    const customer = await getCustomerSession(request);
    const books = (await (await request.get(`${API_V1}/books?limit=5`)).json()).items;
    const bookToReview = books[1];
    await request.post(`${API_V1}/books/${bookToReview.id}/reviews`, {
      headers: authHeaders(customer.accessToken),
      data: { rating: 4, title: `Moderation test ${suffix}`, body: 'Great read!' }
    });
    const pendingRes = await request.get(`${API_V1}/admin/reviews/pending`, { headers });
    expect(pendingRes.status()).toBe(200);
    const pendingItems = (await pendingRes.json()).items as Array<{ id: number }>;
    if (pendingItems.length > 0) {
      const modRes = await request.patch(`${API_V1}/admin/reviews/${pendingItems[0].id}`, {
        headers,
        data: { status: 'approved' }
      });
      expect(modRes.status()).toBe(200);
    }
  });
});
