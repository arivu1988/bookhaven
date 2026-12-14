# BookHaven / Raga Books Playwright Automation

Automated end-to-end (frontend Angular + backend Express API) test suite built with `@playwright/test`.

## Structure

- `playwright.config.ts` — Defines `api` and `chromium` projects and auto-starts Backend (`:3000`) and Frontend (`:4200`) when not already running.
- `support/test-data.ts` — Base URLs and seeded test credentials (`admin@bookhaven.local`, `customer6@bookhaven.local`).
- `support/auth.ts` — Cached API login helpers and browser `localStorage` session injection (respects `/api/v1/auth` rate limits).
- `tests/api/` — Direct API contract & integration tests (`health-and-catalog`, `auth`, `account-cart-orders`, `admin`).
- `tests/e2e/` — Full browser UI flows (`storefront-navigation`, `auth-and-account`, `book-cart-checkout`, `admin-console`).

## Prerequisites

1. MySQL 8 running (`docker compose up -d mysql` from repo root).
2. Schema migrated and seeded (`cd Backend && npm run migrate && npm run seed`).
3. Dependencies installed (`cd e2e && npm install && npx playwright install chromium`).

## Commands

```powershell
cd e2e
npm test          # Run both API and Chromium E2E tests
npm run test:api  # Run API tests only
npm run test:ui   # Run Frontend E2E tests only
npm run report    # Open HTML report
```

To run against already-started servers without letting Playwright spawn them:

```powershell
$env:PW_SKIP_WEBSERVER = "1"
npm test
```
