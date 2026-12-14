import { test, expect } from '@playwright/test';
import { getAdminSession, injectAuthSession } from '../../support/auth';

test.describe('Frontend E2E: Admin Console', () => {
  test('admin dashboard, tabs, and management routes load real data', async ({ page, request }) => {
    const adminSession = await getAdminSession(request);
    await injectAuthSession(page, adminSession);

    const pageErrors: Error[] = [];
    page.on('pageerror', (err) => pageErrors.push(err));

    await page.goto('/admin');
    await expect(page.locator('aside.ink-sidebar .brand-badge')).toContainText('ADMIN CONSOLE');
    await expect(page.locator('.kpi-grid .kpi-card')).toHaveCount(4);

    // Switch through key admin dashboard tabs
    for (const tabLabel of [
      'Catalogue Manager',
      'Inventory & Stock',
      'Orders & Refunds',
      'Review Moderation',
      'Shelves & Banners',
      'Coupons & Promos',
      'CMS Static Pages'
    ]) {
      await page.locator('nav.sidebar-nav button.nav-item', { hasText: tabLabel }).click();
      await expect(page.locator('main.admin-main-area')).toBeVisible();
    }

    // Dedicated admin routes
    await page.goto('/admin/books');
    await expect(page.locator('h1.page-title')).toContainText('Books');
    await expect(page.locator('table.data-table tbody tr').first()).toBeVisible();

    await page.goto('/admin/orders');
    await expect(page.locator('h1.page-title')).toContainText('Orders');
    await expect(page.locator('table.data-table tbody tr').first()).toBeVisible();

    await page.goto('/admin/inventory');
    await expect(page.locator('h1.page-title')).toContainText('Inventory');

    await page.goto('/admin/customers');
    await expect(page.locator('h1.page-title')).toContainText('Customers');

    await page.goto('/admin/catalog-masters');
    await expect(page.getByRole('heading', { name: 'Book master details' })).toBeVisible();
    await expect(page.locator('article.record').first()).toBeVisible();

    expect(pageErrors).toEqual([]);
  });
});
