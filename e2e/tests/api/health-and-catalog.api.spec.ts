import { test, expect } from '@playwright/test';
import { API_URL, API_V1 } from '../../support/test-data';

test.describe('API: Health, Docs & Public Catalog', () => {
  test('health endpoints report live and database ready', async ({ request }) => {
    const live = await request.get(`${API_URL}/health/live`);
    expect(live.status()).toBe(200);
    expect(await live.json()).toEqual({ status: 'ok' });

    const ready = await request.get(`${API_URL}/health/ready`);
    expect(ready.status()).toBe(200);
    expect(await ready.json()).toEqual({ status: 'ready' });
  });

  test('OpenAPI spec JSON is served', async ({ request }) => {
    const res = await request.get(`${API_URL}/api-docs.json`);
    expect(res.status()).toBe(200);
    const spec = await res.json();
    expect(spec.openapi).toBeTruthy();
    expect(spec.paths).toBeTruthy();
  });

  test('GET /books supports pagination, search, language, price range, inStock, and sort', async ({ request }) => {
    const listRes = await request.get(`${API_V1}/books?page=1&limit=5`);
    expect(listRes.status()).toBe(200);
    const listBody = await listRes.json();
    expect(Array.isArray(listBody.items)).toBe(true);
    expect(listBody.items.length).toBeGreaterThan(0);
    expect(listBody.items.length).toBeLessThanOrEqual(5);
    expect(listBody.pagination.page).toBe(1);
    expect(listBody.pagination.limit).toBe(5);
    expect(listBody.pagination.total).toBeGreaterThanOrEqual(listBody.items.length);

    // Search in Tamil and English
    const tamilRes = await request.get(`${API_V1}/books`, { params: { q: 'நிழல்களின்' } });
    expect(tamilRes.status()).toBe(200);
    const tamilBody = await tamilRes.json();
    expect(tamilBody.items.some((b: any) => b.slug === 'nizhalgalin-oorvalam')).toBe(true);

    // Filter by language alias
    const enRes = await request.get(`${API_V1}/books`, { params: { language: 'english' } });
    expect(enRes.status()).toBe(200);
    const enBody = await enRes.json();
    expect(enBody.items.length).toBeGreaterThan(0);
    for (const book of enBody.items) {
      expect(book.languageCode).toBe('en');
    }

    // Price sort ascending
    const sortRes = await request.get(`${API_V1}/books`, { params: { sort: 'price_asc', limit: 24 } });
    expect(sortRes.status()).toBe(200);
    const sorted = (await sortRes.json()).items as Array<{ pricePaise: number | string }>;
    for (let i = 1; i < sorted.length; i++) {
      expect(Number(sorted[i].pricePaise)).toBeGreaterThanOrEqual(Number(sorted[i - 1].pricePaise));
    }

    // Price bracket filter
    const priceRes = await request.get(`${API_V1}/books`, {
      params: { minPrice: '20000', maxPrice: '35000', inStock: 'true' }
    });
    expect(priceRes.status()).toBe(200);
    for (const book of (await priceRes.json()).items) {
      expect(Number(book.pricePaise)).toBeGreaterThanOrEqual(20000);
      expect(Number(book.pricePaise)).toBeLessThanOrEqual(35000);
      expect(Number(book.availableQuantity)).toBeGreaterThan(0);
    }
  });

  test('GET /books rejects invalid filter parameters with 400 VALIDATION_ERROR', async ({ request }) => {
    const badPrice = await request.get(`${API_V1}/books`, { params: { minPrice: '50000', maxPrice: '10000' } });
    expect(badPrice.status()).toBe(400);
    expect((await badPrice.json()).error.code).toBe('VALIDATION_ERROR');

    const badSort = await request.get(`${API_V1}/books`, { params: { sort: 'unknown_sort' } });
    expect(badSort.status()).toBe(400);
    expect((await badSort.json()).error.code).toBe('VALIDATION_ERROR');

    const badLang = await request.get(`${API_V1}/books`, { params: { language: '12345!' } });
    expect(badLang.status()).toBe(400);
    expect((await badLang.json()).error.code).toBe('VALIDATION_ERROR');
  });

  test('GET /books/:slug returns full detail and 404 for missing slug', async ({ request }) => {
    const okRes = await request.get(`${API_V1}/books/the-tamil-sea`);
    expect(okRes.status()).toBe(200);
    const book = await okRes.json();
    expect(book.slug).toBe('the-tamil-sea');
    expect(book.title).toBe('The Tamil Sea');
    expect(Array.isArray(book.authors)).toBe(true);
    expect(Array.isArray(book.categories)).toBe(true);

    const missing = await request.get(`${API_V1}/books/non-existent-book-slug-xyz`);
    expect(missing.status()).toBe(404);
    expect((await missing.json()).error.code).toBe('NOT_FOUND');
  });

  test('publishers, authors, categories, facets, and storefront endpoints return valid data', async ({ request }) => {
    const [pubs, authors, cats, facets, settings, shelves, slides] = await Promise.all([
      request.get(`${API_V1}/publishers`),
      request.get(`${API_V1}/authors`),
      request.get(`${API_V1}/categories`),
      request.get(`${API_V1}/book-facets`),
      request.get(`${API_V1}/storefront/settings`),
      request.get(`${API_V1}/storefront/shelves`),
      request.get(`${API_V1}/hero-slides`)
    ]);

    expect(pubs.status()).toBe(200);
    const pubList = (await pubs.json()).items;
    expect(pubList.length).toBeGreaterThan(0);

    expect(authors.status()).toBe(200);
    const authorList = (await authors.json()).items;
    expect(authorList.length).toBeGreaterThan(0);

    expect(cats.status()).toBe(200);
    const catList = (await cats.json()).items;
    expect(catList.length).toBeGreaterThan(0);

    expect(facets.status()).toBe(200);
    expect((await facets.json()).languages).toContain('ta');

    expect(settings.status()).toBe(200);
    expect(typeof (await settings.json()).freeShipThresholdPaise).toBe('number');

    expect(shelves.status()).toBe(200);
    expect(Array.isArray((await shelves.json()).items)).toBe(true);

    expect(slides.status()).toBe(200);
    expect(typeof (await slides.json()).maxSlides).toBe('number');

    // Drill-down endpoints for first publisher, author, and category
    const pubDetail = await request.get(`${API_V1}/publishers/${pubList[0].slug}`);
    expect(pubDetail.status()).toBe(200);
    const pubBooks = await request.get(`${API_V1}/publishers/${pubList[0].slug}/books`);
    expect(pubBooks.status()).toBe(200);

    const authorDetail = await request.get(`${API_V1}/authors/${authorList[0].slug}`);
    expect(authorDetail.status()).toBe(200);
    expect(Array.isArray((await authorDetail.json()).books)).toBe(true);

    const catBooks = await request.get(`${API_V1}/categories/${catList[0].slug}/books`);
    expect(catBooks.status()).toBe(200);
  });

  test('unknown API route returns 404 NOT_FOUND', async ({ request }) => {
    const res = await request.get(`${API_V1}/does-not-exist`);
    expect(res.status()).toBe(404);
    expect((await res.json()).error.code).toBe('NOT_FOUND');
  });
});
