import { test, expect } from '@playwright/test';
import { API_V1 } from '../../support/test-data';
import { authHeaders, getCustomerSession, injectAuthSession } from '../../support/auth';

test.describe('Frontend E2E: Book Details, Wishlist, Cart & Checkout', () => {
  test('book detail, wishlist toggle, shopping bag, coupon, and COD checkout complete an order', async ({
    page,
    request
  }) => {
    const session = await getCustomerSession(request);
    const headers = authHeaders(session.accessToken);

    // Ensure clean cart before starting UI flow
    const existingCart = await request.get(`${API_V1}/cart`, { headers });
    for (const item of (await existingCart.json()).items) {
      await request.delete(`${API_V1}/cart/items/${item.bookId}`, { headers });
    }

    await injectAuthSession(page, session);

    // 1. Open book detail page
    await page.goto('/books/the-tamil-sea');
    await expect(page.locator('.details-col')).toContainText('The Tamil Sea');
    await expect(page.locator('.stock-status')).toContainText('In Stock');

    // Check pincode estimator
    await page.locator('.pin-form input').fill('600004');
    await page.getByRole('button', { name: 'CHECK PIN' }).click();
    await expect(page.locator('.pin-result')).toBeVisible();

    // 2. Toggle wishlist and verify on /wishlist
    const wishBtn = page.locator('button.wish-toggle-btn');
    await wishBtn.click();
    await page.goto('/wishlist');
    await expect(page.locator('a.wish-title[href="/books/the-tamil-sea"]')).toBeVisible();

    // 3. Return to book detail and Add to Bag
    await page.goto('/books/the-tamil-sea');
    await page.getByRole('button', { name: /ADD TO BAG/i }).click();
    await expect(page.locator('.cart-badge-dot')).toHaveText('1');

    // 4. Open /cart, increment quantity, apply TEST25 coupon, proceed to checkout
    await page.goto('/cart');
    await expect(page.locator('.cart-line')).toHaveCount(1);
    await page.locator('button[aria-label="Increase quantity"]').click();
    await expect(page.locator('.cart-line .qty-stepper span')).toHaveText('2');

    await page.locator('.cpn-form input').fill('TEST25');
    await page.locator('.cpn-form button').click();
    await expect(page.locator('.coupon-active-badge')).toContainText('TEST25');

    await page.locator('a.btn-checkout').click();
    await expect(page).toHaveURL(/\/checkout/);

    // 5. Checkout Step 1 -> Step 2 -> Step 3 (COD) -> Step 4 (Confirmed)
    await expect(page.getByRole('heading', { name: 'Shipping Destination' })).toBeVisible();
    await page.getByRole('button', { name: /CONTINUE TO SHIPPING OPTIONS/i }).click();

    await expect(page.getByRole('heading', { name: 'Select Delivery Speed' })).toBeVisible();
    await page.getByRole('button', { name: /PROCEED TO PAYMENT/i }).click();

    await expect(page.getByRole('heading', { name: 'Select Payment Method' })).toBeVisible();
    await page.locator('label.pay-option', { hasText: 'Cash on Delivery' }).click();
    await page.locator('.pay-panel-content input[type="checkbox"]').check();

    await page.locator('button.btn-place-order').click();

    // 6. Confirmation screen
    await expect(page.locator('.confirm-badge')).toContainText('ORDER PLACED SUCCESSFULLY');
    const orderText = await page.locator('.confirm-sub strong').innerText();
    expect(orderText).toMatch(/^BH-/);

    // 7. Verify order appears in Account Orders
    await page.getByRole('link', { name: /Track Delivery Live/i }).click();
    await expect(page).toHaveURL(/\/account\/orders/);
    await expect(page.locator('.orders-list')).toContainText(orderText);
  });
});
