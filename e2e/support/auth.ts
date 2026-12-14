import { expect, type APIRequestContext, type Page } from '@playwright/test';
import { API_V1, SEEDED_ADMIN, SEEDED_CUSTOMER } from './test-data';

export interface AuthSession {
  accessToken: string;
  user: {
    id: number;
    fullName: string;
    email: string;
    role: 'customer' | 'admin';
  };
}

const sessionCache = new Map<string, AuthSession>();

export async function loginViaApi(
  request: APIRequestContext,
  email: string,
  password: string,
  useCache = true
): Promise<AuthSession> {
  const key = email.trim().toLowerCase();
  if (useCache && sessionCache.has(key)) {
    return sessionCache.get(key)!;
  }

  const res = await request.post(`${API_V1}/auth/login`, {
    data: { email, password }
  });
  expect(res.status(), `Login failed for ${email}: ${await res.text()}`).toBe(200);
  const body = (await res.json()) as AuthSession;
  expect(body.accessToken).toBeTruthy();
  expect(body.user.email.toLowerCase()).toBe(key);

  if (useCache) {
    sessionCache.set(key, body);
  }
  return body;
}

export function getCustomerSession(request: APIRequestContext): Promise<AuthSession> {
  return loginViaApi(request, SEEDED_CUSTOMER.email, SEEDED_CUSTOMER.password, true);
}

export function getAdminSession(request: APIRequestContext): Promise<AuthSession> {
  return loginViaApi(request, SEEDED_ADMIN.email, SEEDED_ADMIN.password, true);
}

export function authHeaders(token: string): Record<string, string> {
  return { Authorization: `Bearer ${token}` };
}

export async function injectAuthSession(page: Page, session: AuthSession): Promise<void> {
  const staffRole = session.user.role === 'admin' ? 'ADMIN' : 'CUSTOMER';
  await page.addInitScript(
    ({ token, user, role }) => {
      localStorage.setItem('bookhaven_token', token);
      localStorage.setItem('bookhaven_user', JSON.stringify(user));
      localStorage.setItem('bh_staff_role', role);
    },
    { token: session.accessToken, user: session.user, role: staffRole }
  );
}
