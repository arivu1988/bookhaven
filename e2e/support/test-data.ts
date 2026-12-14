export const API_URL = process.env.API_BASE_URL || 'http://localhost:3000';
export const API_V1 = `${API_URL}/api/v1`;
export const FRONTEND_URL = process.env.FRONTEND_BASE_URL || 'http://localhost:4200';

export const SEEDED_ADMIN = {
  email: process.env.E2E_ADMIN_EMAIL || 'admin@bookhaven.local',
  password: process.env.E2E_ADMIN_PASSWORD || 'Test@123456789'
};

export const SEEDED_CUSTOMER = {
  email: process.env.E2E_CUSTOMER_EMAIL || 'customer6@bookhaven.local',
  password: process.env.E2E_CUSTOMER_PASSWORD || 'Test@123456789'
};

export const SEEDED_CUSTOMER_ALT = {
  email: process.env.E2E_CUSTOMER_ALT_EMAIL || 'customer7@bookhaven.local',
  password: process.env.E2E_CUSTOMER_ALT_PASSWORD || 'Test@123456789'
};

export function uniqueSuffix(): string {
  return `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
}
