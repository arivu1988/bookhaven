import { test, expect } from '@playwright/test';
import { API_V1, uniqueSuffix } from '../../support/test-data';
import { authHeaders, getCustomerSession } from '../../support/auth';

test.describe('API: Account, Cart, Checkout, Orders & Reviews', () => {
  test('address book and wishlist CRUD for authenticated customer', async ({ request }) => {
    const session = await getCustomerSession(request);
    const headers = authHeaders(session.accessToken);

    // Create address
    const createRes = await request.post(`${API_V1}/account/addresses`, {
      headers,
      data: {
        recipientName: 'Test Reader',
        phone: '9876543210',
        addressLine1: '42 South Mada Street',
        city: 'Chennai',
        state: 'Tamil Nadu',
        postalCode: '600004',
        countryCode: 'IN',
        isDefault: false
      }
    });
    expect(createRes.status()).toBe(201);
    const createdAddr = await createRes.json();
    expect(createdAddr.id).toBeGreaterThan(0);

    // List addresses includes created address
    const listRes = await request.get(`${API_V1}/account/addresses`, { headers });
    expect(listRes.status()).toBe(200);
    const addresses = (await listRes.json()).items as Array<{ id: number; recipientName: string }>;
    expect(addresses.some((a) => a.id === createdAddr.id)).toBe(true);

    // Update address
    const patchRes = await request.patch(`${API_V1}/account/addresses/${createdAddr.id}`, {
      headers,
      data: { locality: 'Mylapore' }
    });
    expect(patchRes.status()).toBe(200);

    // Set default
    const defRes = await request.post(`${API_V1}/account/addresses/${createdAddr.id}/default`, { headers });
    expect(defRes.status()).toBe(200);
    expect((await defRes.json()).isDefault).toBe(true);

    // Delete created address
    const delRes = await request.delete(`${API_V1}/account/addresses/${createdAddr.id}`, { headers });
    expect(delRes.status()).toBe(200);

    // Wishlist add / list / remove
    const booksRes = await request.get(`${API_V1}/books?limit=5`);
    const firstBook = (await booksRes.json()).items[0];

    const addWish = await request.post(`${API_V1}/account/wishlist/${firstBook.id}`, { headers });
    expect(addWish.status()).toBe(200);

    const listWish = await request.get(`${API_V1}/account/wishlist`, { headers });
    expect(listWish.status()).toBe(200);
    expect((await listWish.json()).items.some((w: any) => Number(w.id) === Number(firstBook.id))).toBe(true);

    const delWish = await request.delete(`${API_V1}/account/wishlist/${firstBook.id}`, { headers });
    expect(delWish.status()).toBe(200);
  });

  test('cart operations, coupon checkout (COD), order retrieval, and cancellation', async ({ request }) => {
    const session = await getCustomerSession(request);
    const headers = authHeaders(session.accessToken);

    // Pick an in-stock book with < 50 units so we can test 409 OUT_OF_STOCK cleanly
    const booksRes = await request.get(`${API_V1}/books?inStock=true&limit=20`);
    expect(booksRes.status()).toBe(200);
    const book = (await booksRes.json()).items.find(
      (b: any) => Number(b.availableQuantity) >= 3 && Number(b.availableQuantity) < 50
    );
    expect(book).toBeTruthy();

    // Ensure customer has an address
    const addrListRes = await request.get(`${API_V1}/account/addresses`, { headers });
    let addressId = (await addrListRes.json()).items[0]?.id;
    if (!addressId) {
      const created = await request.post(`${API_V1}/account/addresses`, {
        headers,
        data: {
          recipientName: 'Order Customer',
          phone: '9876543211',
          addressLine1: '10 Anna Salai',
          city: 'Chennai',
          state: 'Tamil Nadu',
          postalCode: '600002',
          countryCode: 'IN',
          isDefault: true
        }
      });
      addressId = (await created.json()).id;
    }

    // Clear existing cart items if any
    const initialCart = await request.get(`${API_V1}/cart`, { headers });
    expect(initialCart.status()).toBe(200);
    for (const item of (await initialCart.json()).items) {
      const delItem = await request.delete(`${API_V1}/cart/items/${item.bookId}`, { headers });
      expect(delItem.status()).toBe(200);
    }

    // Add and explicitly test DELETE /cart/items/:bookId
    const tempAdd = await request.post(`${API_V1}/cart/items`, {
      headers,
      data: { bookId: Number(book.id), quantity: 1 }
    });
    expect(tempAdd.status()).toBe(200);
    const tempDel = await request.delete(`${API_V1}/cart/items/${book.id}`, { headers });
    expect(tempDel.status()).toBe(200);

    // Empty cart checkout fails with 400 EMPTY_CART
    const emptyCheckout = await request.post(`${API_V1}/orders`, {
      headers,
      data: { addressId, paymentMethod: 'cod' }
    });
    expect(emptyCheckout.status()).toBe(400);
    expect((await emptyCheckout.json()).error.code).toBe('EMPTY_CART');

    // Add item to cart
    const addRes = await request.post(`${API_V1}/cart/items`, {
      headers,
      data: { bookId: Number(book.id), quantity: 1 }
    });
    expect(addRes.status()).toBe(200);

    // Update quantity to 2
    const patchRes = await request.patch(`${API_V1}/cart/items/${book.id}`, {
      headers,
      data: { quantity: 2 }
    });
    expect(patchRes.status()).toBe(200);

    // Excess quantity fails with 409 OUT_OF_STOCK or 400 VALIDATION_ERROR
    const overflowRes = await request.post(`${API_V1}/cart/items`, {
      headers,
      data: { bookId: Number(book.id), quantity: 50 }
    });
    expect(overflowRes.status()).toBe(409);
    expect((await overflowRes.json()).error.code).toBe('OUT_OF_STOCK');

    // Verify cart subtotal
    const cartRes = await request.get(`${API_V1}/cart`, { headers });
    expect(cartRes.status()).toBe(200);
    const cartBody = await cartRes.json();
    expect(cartBody.items.length).toBe(1);
    expect(Number(cartBody.items[0].quantity)).toBe(2);
    expect(Number(cartBody.subtotalPaise)).toBe(Number(book.pricePaise) * 2);

    // Invalid coupon check
    const badCouponRes = await request.post(`${API_V1}/orders`, {
      headers,
      data: { addressId, paymentMethod: 'cod', couponCode: 'NOPE999' }
    });
    expect(badCouponRes.status()).toBe(400);
    expect((await badCouponRes.json()).error.code).toBe('INVALID_COUPON');

    // Checkout with seeded TEST25 coupon (min 25000 paise -> 250 INR, 2500 paise off)
    const orderRes = await request.post(`${API_V1}/orders`, {
      headers,
      data: { addressId, paymentMethod: 'cod', couponCode: 'TEST25' }
    });
    expect(orderRes.status()).toBe(201);
    const orderBody = await orderRes.json();
    expect(orderBody.order.status).toBe('confirmed');
    expect(Number(orderBody.order.discountPaise)).toBe(2500);
    expect(orderBody.payment.provider).toBe('cod');

    // Fetch order list & order detail
    const ordersList = await request.get(`${API_V1}/orders`, { headers });
    expect(ordersList.status()).toBe(200);
    expect((await ordersList.json()).items.some((o: any) => Number(o.id) === orderBody.order.id)).toBe(true);

    const orderDetail = await request.get(`${API_V1}/orders/${orderBody.order.id}`, { headers });
    expect(orderDetail.status()).toBe(200);
    const detailJson = await orderDetail.json();
    expect(detailJson.items.length).toBe(1);
    expect(detailJson.orderNumber).toBe(orderBody.order.orderNumber);

    // Cancel order
    const cancelRes = await request.post(`${API_V1}/orders/${orderBody.order.id}/cancel`, { headers });
    expect(cancelRes.status()).toBe(200);
    expect((await cancelRes.json()).status).toBe('cancelled');
  });

  test('reviews: list approved reviews and submit pending review', async ({ request }) => {
    const session = await getCustomerSession(request);
    const headers = authHeaders(session.accessToken);

    const booksRes = await request.get(`${API_V1}/books?limit=10`);
    const books = (await booksRes.json()).items as Array<{ id: number }>;
    // Customer 6 is seeded with review on book index 5; pick another book or tolerate 409 if re-run
    const targetBook = books[0];

    const listRes = await request.get(`${API_V1}/books/${targetBook.id}/reviews`);
    expect(listRes.status()).toBe(200);
    const listBody = await listRes.json();
    expect(listBody).toHaveProperty('summary');
    expect(Array.isArray(listBody.items)).toBe(true);

    const submitRes = await request.post(`${API_V1}/books/${targetBook.id}/reviews`, {
      headers,
      data: {
        rating: 5,
        title: `Thoughtful edition ${uniqueSuffix()}`,
        body: 'Excellent print quality and faithful Tamil typography.'
      }
    });
    expect([201, 409]).toContain(submitRes.status());
    if (submitRes.status() === 201) {
      expect((await submitRes.json()).status).toBe('pending');
    }
  });
});
