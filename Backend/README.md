# BookHaven API

Node.js 20+, Express, TypeScript, and MySQL 8 backend starter for the BookHaven physical-book store. It provides customer authentication, Tamil/Unicode catalog data, publisher/author/category browsing, cart and wishlist, address book, coupons, checkout/order history, Razorpay webhook processing, reviews, admin catalog/inventory/order tools, and chunked CSV import.

## Implemented scope and production boundaries

- One store/inventory owner; physical books only.
- Catalog text uses MySQL `utf8mb4`; book search currently uses indexed lookups plus SQL substring matching. This is not a Tamil transliteration/stemming engine.
- Order checkout currently uses **zero shipping and zero tax**. Configure verified shipping/tax rules before taking real orders.
- Online orders reserve stock for 20 minutes. The API process releases expired reservations on a background interval; keep at least one API instance running and monitor its logs.
- Razorpay order creation and signed payment webhooks are implemented. Configure/test Razorpay credentials and webhook events in test mode before production. A captured payment arriving after an order was cancelled is marked paid and recorded for manual refund review; no automatic refund API is implemented.
- Shipment records are maintained through admin order updates; carrier-label purchasing/tracking synchronization is not integrated.
- OTP login, password reset, email/SMS/WhatsApp notifications, returns workflow, GST invoices, multiple warehouses, marketplace publisher access/payouts, and ebook delivery are not implemented.

Do not treat this starter as production-ready until tax/shipping/returns rules, payment-provider setup, account recovery, monitoring, backups, privacy/retention, and operational procedures are configured and tested.

## Requirements

- Node.js 20 or newer and npm.
- MySQL 8.0.16 or newer.
- A Razorpay account only if online payments are enabled.

## Local setup

1. Create a local MySQL database and application user (use a unique password):

   ```sql
   CREATE DATABASE bookhaven
     CHARACTER SET utf8mb4
     COLLATE utf8mb4_0900_ai_ci;

   CREATE USER 'bookhaven_app'@'localhost'
     IDENTIFIED BY 'REPLACE_WITH_A_LONG_RANDOM_PASSWORD';

   GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, INDEX, REFERENCES
     ON bookhaven.* TO 'bookhaven_app'@'localhost';
   ```

2. Copy `.env.example` to `.env`. Set database credentials and generate a random `JWT_SECRET` of at least 32 characters. Keep `.env` private and never commit real credentials.
3. Install dependencies, apply migrations, and start the dev server:

   ```powershell
   npm ci
   npm run migrate
   npm run dev
   ```

   For a local test database, add sample users, publishers, books, inventory, addresses,
   carts, coupons, reviews and orders:

   ```powershell
   npm run seed
   ```

4. Create the first admin user from a PowerShell session with protected environment variables:

   ```powershell
   $env:BOOKHAVEN_ADMIN_EMAIL = "admin@example.com"
   $env:BOOKHAVEN_ADMIN_PASSWORD = "use-a-unique-password-of-at-least-16-characters"
   $env:BOOKHAVEN_ADMIN_NAME = "BookHaven Admin"
   npm run admin:create
   Remove-Item Env:BOOKHAVEN_ADMIN_EMAIL, Env:BOOKHAVEN_ADMIN_PASSWORD, Env:BOOKHAVEN_ADMIN_NAME
   ```

5. Build and run the compiled server:

   ```powershell
   npm run build
   npm start
   ```

Health endpoints are `/health/live` and `/health/ready`. API base path defaults to `/api/v1`.

## Hostinger VPS deployment

1. Create a MySQL 8 database and user in Hostinger. If the database is on another host, allow connections only from the VPS IP; do not expose port 3306 publicly.
2. Deploy the repository to the VPS, install Node.js 20 or newer, and enter `Backend/Backend`.
3. Create a private `.env` there with `NODE_ENV=production`, `PORT=3000`, `API_BASE_PATH=/api/v1`, the Hostinger `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, and `DB_PASSWORD`, a unique `JWT_SECRET` of at least 32 characters, and `FRONTEND_ORIGIN` set to the exact HTTPS frontend origin. Add Razorpay credentials only when online payments are enabled. Never commit or share `.env`.
4. Install, build, and apply the schema:

   ```sh
   npm ci
   npm run build
   npm run migrate
   ```

5. Create the first admin with `npm run admin:create` and temporary `BOOKHAVEN_ADMIN_EMAIL`, `BOOKHAVEN_ADMIN_PASSWORD` (at least 16 characters), and optional `BOOKHAVEN_ADMIN_NAME` environment variables. Unset those variables afterwards.
6. Run `dist/server.js` under a process manager such as PM2 or systemd. Put Nginx in front of it, proxy HTTPS traffic to `127.0.0.1:3000`, and keep the API port private. Check `/health/ready` after deployment.

Do not run `npm run seed` in production: it deletes existing application data and inserts demo users with a known test password. Point the frontend's production API URL to `https://<your-api-domain>/api/v1`.

## API outline

Interactive OpenAPI/Swagger reference: `http://localhost:3000/api-docs` (OpenAPI JSON: `http://localhost:3000/api-docs.json`). In Swagger UI, use **Authorize** with an access token returned by `POST /api/v1/auth/login`; do not enter `JWT_SECRET`.

All JSON responses use camelCase for application fields; money values are integer paise (large MySQL `BIGINT` values may be serialized as strings). Authenticated endpoints require `Authorization: Bearer <accessToken>`.

| Method | Path | Access | Purpose |
|---|---|---|---|
| POST | `/api/v1/auth/register` | Public | Create customer account |
| POST | `/api/v1/auth/login` | Public | Login and receive one-hour access token |
| GET | `/api/v1/auth/me` | Customer | Current user |
| GET | `/api/v1/books` | Public | Search/list books with `q`, `language`, `publisher`, `category`, `minPrice`, `maxPrice`, `inStock`, `sort`, `page`, `limit` |
| GET | `/api/v1/books/:slug` | Public | Book details, authors and categories |
| GET | `/api/v1/publishers`, `/api/v1/publishers/:slug`, `/api/v1/publishers/:slug/books` | Public | Publisher listings, detail and books |
| GET | `/api/v1/authors`, `/api/v1/authors/:slug` | Public | Author listings and detail with books |
| GET | `/api/v1/categories` | Public | Active categories |
| GET | `/api/v1/categories/:slug/books` | Public | Books in a category |
| GET/POST/DELETE | `/api/v1/account/addresses`, `/api/v1/account/addresses/:id` | Customer | List/create/delete own addresses |
| PATCH/POST | `/api/v1/account/addresses/:id`, `/api/v1/account/addresses/:id/default` | Customer | Update own address or select default |
| GET/POST/DELETE | `/api/v1/account/wishlist`, `/api/v1/account/wishlist/:bookId` | Customer | Manage wishlist |
| GET | `/api/v1/cart` | Customer | Current cart and subtotal |
| POST/PATCH/DELETE | `/api/v1/cart/items` and `/items/:bookId` | Customer | Add/update/remove cart item |
| POST | `/api/v1/orders` | Customer | Checkout using `{ "addressId": 1, "paymentMethod": "cod" }` or `"razorpay"`; optional `couponCode` |
| GET | `/api/v1/orders`, `/api/v1/orders/:id` | Customer | Own order history/details |
| POST | `/api/v1/orders/:id/cancel` | Customer | Cancel an eligible unpaid/COD order |
| POST | `/api/v1/payments/razorpay/order` | Customer | Create/reuse a Razorpay payment order for `{ "orderId": 1 }` |
| POST | `/api/v1/payments/razorpay/webhook` | Razorpay | Signed provider webhook; configure `payment.captured` and `payment.failed` |
| GET/POST | `/api/v1/books/:bookId/reviews` | Public/Customer | List approved reviews / submit review for moderation |
| GET | `/api/v1/admin/dashboard` | Admin | Order, sales and low-stock summary |
| GET | `/api/v1/admin/audit-logs` | Admin | Recent admin mutation audit entries |
| POST/PATCH | `/api/v1/admin/books` and `/books/:id` | Admin | Create/update books and author/category links |
| GET | `/api/v1/admin/books` | Admin | List all books including drafts |
| PUT | `/api/v1/admin/books/:id/inventory` | Admin | Set on-hand stock without reducing reserved units |
| POST | `/api/v1/admin/books/import` | Admin | Import 1–500 CSV rows per request (`Content-Type: text/csv`) |
| GET/POST/PATCH | `/api/v1/admin/publishers`, `/api/v1/admin/authors`, `/api/v1/admin/categories` | Admin | List/create/update catalog references |
| GET/POST/PATCH | `/api/v1/admin/coupons`, `/api/v1/admin/coupons/:id/status` | Admin | List, create and enable/disable coupons |
| GET/PATCH | `/api/v1/admin/orders`, `/api/v1/admin/orders/:id/status` | Admin | View/update allowed order/shipment states |
| GET/PATCH | `/api/v1/admin/reviews/pending`, `/api/v1/admin/reviews/:id` | Admin | Moderate reviews |
| GET/PUT | `/api/v1/admin/cms` | Admin | Read/save store address, WhatsApp, support hours and free-shipping threshold (paise) |
| GET/PATCH | `/api/v1/admin/shelves`, `/api/v1/admin/shelves/:id` | Admin | List shelves and set visibility |
| GET | `/api/v1/storefront/settings`, `/api/v1/storefront/shelves` | Public | Read public store settings and enabled shelf configuration |

### CSV import format

Header names are case-sensitive. Required fields: `title,slug,languageCode,pricePaise,stockQuantity`. Optional fields: `isbn13,format,description,coverImageUrl,mrpPaise,publisherSlug`.

```csv
title,slug,isbn13,languageCode,format,pricePaise,mrpPaise,stockQuantity,publisherSlug
Sample Tamil Novel,sample-tamil-novel,9781234567890,ta,paperback,29900,35000,12,sample-publisher
```

Rows in a request are inserted atomically: a validation or database error rolls back the batch. Split larger catalogs into batches of at most 500 rows and retain/import error logs in the calling tool. Publisher slugs must already exist.

## Payment flow

1. Customer creates a cart and chooses an owned delivery address.
2. `POST /orders` re-reads current prices, validates/reserves stock, computes coupon totals, snapshots the order, then returns its ID. Unpaid online orders expire after 20 minutes.
3. For Razorpay, call `/payments/razorpay/order` and use the returned `keyId`, `providerOrderId`, `amountPaise`, and `currency` with Razorpay Checkout.
4. Configure Razorpay webhooks to the API webhook path. The backend verifies HMAC signatures, then reconciles provider order, amount, and currency before changing payment/order/stock state.
5. Poll the customer's order detail endpoint for the resulting status. Never mark an order paid based only on browser-provided checkout success.

Never store card numbers/CVV. Keep provider secrets server-side. The API requires all three Razorpay settings before it accepts a positive-value Razorpay checkout.

## Migrations and operational notes

- Put schema changes in new numbered SQL files in `migrations/`; do not edit an applied migration.
- Admin CMS and shelf settings are added by `007_admin_storefront_settings.sql`; apply with `npm run migrate` before deploying the updated API.
- `npm run migrate` records successfully applied filenames in `schema_migrations`. MySQL DDL may auto-commit; if a migration fails partway, inspect the schema and repair deliberately before rerunning.
- IDs and all prices/quantities sent by the API are validated server-side; SQL values are parameterized. Do not construct query fragments from untrusted input.
- Checkout and inventory adjustments use InnoDB transactions and row locks. Test for deadlocks/concurrent checkouts under load; implement bounded retries where needed.
- Successful and failed mutating admin API requests are recorded in `audit_logs` without request-body contents.
- MySQL full-text search for Tamil is not enabled. Benchmark real catalog queries, then add a dedicated Tamil-aware search engine if needed.
- Back up and test restore procedures. Use TLS and least-privilege users in production, separate migration credentials, a secret manager, access logging, alerting, and verified retention/deletion policies.
- Before launch, review applicable Indian GST, invoicing, consumer protection, privacy, and returns obligations with qualified professionals.

## Tests

```powershell
npm test
npm run build
```

Integration testing requires a disposable MySQL 8 database and Razorpay test credentials. Unit tests cover pricing calculations; add end-to-end coverage for payment webhooks, concurrent stock reservations, migrations, and admin permissions before production.
