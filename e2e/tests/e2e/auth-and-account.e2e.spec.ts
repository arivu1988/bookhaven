import { test, expect } from '@playwright/test';
import { uniqueSuffix } from '../../support/test-data';

test.describe('Frontend E2E: Auth, Registration & Account', () => {
  test('unauthenticated visit to /admin redirects to /sign-in with returnUrl', async ({ page }) => {
    await page.goto('/admin');
    await expect(page).toHaveURL(/\/sign-in\?returnUrl=%2Fadmin/);
    await expect(page.getByRole('heading', { name: 'Sign in with email' })).toBeVisible();
  });

  test('new reader registers, views account tabs, signs out, and signs back in', async ({ page }) => {
    const suffix = uniqueSuffix();
    const email = `ui.reader.${suffix}@bookhaven.local`;
    const password = 'ReaderUiPass@2026!';
    const fullName = `UI Reader ${suffix}`;

    await page.goto('/sign-in');

    // Switch to register mode
    await page.getByRole('button', { name: /New reader\? Create account/i }).click();
    await expect(page.getByRole('heading', { name: 'Create your account' })).toBeVisible();

    const authCard = page.locator('.auth-card');
    await authCard.locator('input[name="fullName"]').fill(fullName);
    await authCard.locator('input[name="email"]').fill(email);
    await authCard.locator('input[name="password"]').fill(password);
    await authCard.getByRole('button', { name: /CREATE ACCOUNT & SIGN IN/i }).click();

    // Redirected to /account and header shows logged-in user chip
    await expect(page).toHaveURL(/\/account/);
    await expect(page.locator('.user-name-label')).toContainText(fullName);

    // Reload preserves authenticated session
    await page.reload();
    await expect(page.locator('.user-name-label')).toContainText(fullName);

    // Navigate account tabs
    await page.getByRole('button', { name: /Saved Addresses/i }).click();
    await page.getByRole('button', { name: /Profile & Security/i }).click();
    await page.getByRole('button', { name: /Orders & Tracking/i }).click();

    // Sign out via account menu
    await page.locator('.account-nav button.logout-btn').click();
    await expect(page.locator('a.login-btn')).toBeVisible();

    // Sign back in with the newly created account
    await page.locator('a.login-btn').click();
    await expect(page).toHaveURL(/\/sign-in/);
    await authCard.locator('input[name="email"]').fill(email);
    await authCard.locator('input[name="password"]').fill(password);
    await authCard.getByRole('button', { name: /SIGN IN TO ACCOUNT/i }).click();

    await expect(page).toHaveURL(/\/account/);
    await expect(page.locator('.user-name-label')).toContainText(fullName);
  });
});
