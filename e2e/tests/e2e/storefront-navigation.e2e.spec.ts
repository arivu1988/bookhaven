import { test, expect } from '@playwright/test';

test.describe('Frontend E2E: Storefront, Catalog & Discovery', () => {
  test('home page renders hero, navigation, and featured books without runtime errors', async ({ page }) => {
    const pageErrors: Error[] = [];
    page.on('pageerror', (err) => pageErrors.push(err));

    await page.goto('/');
    await expect(page).toHaveTitle(/Raga Books/i);
    await expect(page.locator('.logo-brand')).toContainText('Raga Books');
    await expect(page.locator('nav.primary-nav')).toBeVisible();
    await expect(page.locator('app-book-card').first()).toBeVisible();
    expect(pageErrors).toEqual([]);
  });

  test('header search navigates to catalog and filters results', async ({ page }) => {
    await page.goto('/');
    const searchInput = page.locator('input[aria-label="Search bookstore"]');
    await searchInput.fill('Tamil Sea');
    await searchInput.press('Enter');

    await expect(page).toHaveURL(/\/(books|search)/);
    await expect(page.locator('.active-search-alert')).toContainText('Tamil Sea');
    await expect(page.locator('app-book-card', { hasText: 'The Tamil Sea' }).first()).toBeVisible();
  });

  test('catalog sidebar filters, sorting, and reset work end-to-end', async ({ page }) => {
    await page.goto('/books');
    await expect(page.locator('app-book-card').first()).toBeVisible();

    // Filter by language English
    const langSelect = page.locator('.filter-group', { hasText: 'Language' }).locator('select');
    await langSelect.selectOption('English');
    await expect(page.locator('.count-num')).not.toHaveText('0');

    // Filter by price bracket
    const priceSelect = page.locator('.filter-group', { hasText: 'Price Bracket' }).locator('select');
    await priceSelect.selectOption('200-400');
    await expect(page.locator('app-book-card').first()).toBeVisible();

    // Reset all filters
    await page.getByRole('button', { name: 'Reset All' }).click();
    await expect(langSelect).toHaveValue('All');
    await expect(priceSelect).toHaveValue('all');
  });

  test('authors and publishers discovery directories and profile pages load', async ({ page }) => {
    await page.goto('/authors');
    await expect(page.locator('h1.page-title')).toContainText('Authors');
    await expect(page.locator('.directory-card').first()).toBeVisible();

    await page.locator('.directory-card a.explore-link').first().click();
    await expect(page).toHaveURL(/\/authors\/.+/);

    await page.goto('/publishers');
    await expect(page.locator('h1.page-title')).toContainText('Publishers');
    await expect(page.locator('.directory-card').first()).toBeVisible();

    await page.locator('.directory-card a.explore-link').first().click();
    await expect(page).toHaveURL(/\/publishers\/.+/);
  });

  test('static policy pages and 404 fallback page render cleanly', async ({ page }) => {
    for (const path of ['/about', '/contact', '/delivery', '/faq']) {
      await page.goto(path);
      await expect(page.locator('#main-content')).toBeVisible();
    }

    await page.goto('/non-existent-page-xyz');
    await expect(page.locator('#main-content')).toBeVisible();
  });
});
