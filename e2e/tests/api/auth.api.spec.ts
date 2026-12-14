import { test, expect } from '@playwright/test';
import { API_V1, SEEDED_CUSTOMER, uniqueSuffix } from '../../support/test-data';
import { authHeaders, getAdminSession, getCustomerSession } from '../../support/auth';

test.describe('API: Authentication & Authorization', () => {
  test('register, duplicate check, refresh cookie, /auth/me, and logout lifecycle', async ({ playwright }) => {
    // Isolated request context so refresh cookies stay scoped to this user
    const apiContext = await playwright.request.newContext();
    const email = `e2e.reader.${uniqueSuffix()}@bookhaven.local`;
    const password = 'ReaderPass@2026!';

    try {
      const regRes = await apiContext.post(`${API_V1}/auth/register`, {
        data: { fullName: 'E2E Reader', email, password }
      });
      expect(regRes.status()).toBe(201);
      const regBody = await regRes.json();
      expect(regBody.user.email).toBe(email.toLowerCase());
      expect(regBody.user.role).toBe('customer');
      expect(regBody.accessToken).toBeTruthy();

      // Duplicate registration should return 409 EMAIL_EXISTS
      const dupRes = await apiContext.post(`${API_V1}/auth/register`, {
        data: { fullName: 'Duplicate Reader', email, password }
      });
      expect(dupRes.status()).toBe(409);
      expect((await dupRes.json()).error.code).toBe('EMAIL_EXISTS');

      // /auth/me succeeds with bearer token
      const meRes = await apiContext.get(`${API_V1}/auth/me`, {
        headers: authHeaders(regBody.accessToken)
      });
      expect(meRes.status()).toBe(200);
      expect((await meRes.json()).email).toBe(email.toLowerCase());

      // Refresh endpoint uses the HTTP-only raga_refresh cookie set on register
      const refreshRes = await apiContext.post(`${API_V1}/auth/refresh`);
      expect(refreshRes.status()).toBe(200);
      const refreshBody = await refreshRes.json();
      expect(refreshBody.accessToken).toBeTruthy();

      // Logout clears the refresh cookie
      const logoutRes = await apiContext.post(`${API_V1}/auth/logout`);
      expect(logoutRes.status()).toBe(204);

      const postLogoutRefresh = await apiContext.post(`${API_V1}/auth/refresh`);
      expect(postLogoutRefresh.status()).toBe(401);
    } finally {
      await apiContext.dispose();
    }
  });

  test('login rejects invalid password and missing auth token returns 401', async ({ request }) => {
    const badLogin = await request.post(`${API_V1}/auth/login`, {
      data: { email: SEEDED_CUSTOMER.email, password: 'WrongPassword123!' }
    });
    expect(badLogin.status()).toBe(401);
    expect((await badLogin.json()).error.code).toBe('INVALID_CREDENTIALS');

    const unauthMe = await request.get(`${API_V1}/auth/me`);
    expect(unauthMe.status()).toBe(401);
    expect((await unauthMe.json()).error.code).toBe('UNAUTHORIZED');
  });

  test('customer cannot access admin endpoints (403 FORBIDDEN) while admin can', async ({ request }) => {
    const customer = await getCustomerSession(request);
    const denied = await request.get(`${API_V1}/admin/dashboard`, {
      headers: authHeaders(customer.accessToken)
    });
    expect(denied.status()).toBe(403);
    expect((await denied.json()).error.code).toBe('FORBIDDEN');

    const admin = await getAdminSession(request);
    const allowed = await request.get(`${API_V1}/admin/dashboard`, {
      headers: authHeaders(admin.accessToken)
    });
    expect(allowed.status()).toBe(200);
    const metrics = await allowed.json();
    expect(metrics).toHaveProperty('totalOrders');
    expect(metrics).toHaveProperty('activeBooks');
  });
});
