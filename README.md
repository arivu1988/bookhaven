# Raga Books

Raga Books storefront and administration application using Angular, a Node.js/Express API, and MySQL.

## Stack
- Angular 20 standalone application, TypeScript, SCSS, RxJS, Angular Router
- Node.js 20+, Express, and TypeScript API in `Backend/`
- MySQL 8 database
- Access and refresh token authentication, protected admin API, catalog, cart, checkout, and orders

## Run locally

### Requirements
- Node.js 20 or newer and npm
- MySQL 8.0.16 or newer

### Start the backend
If you do not already have local MySQL, start the project database with `docker compose up -d mysql`. Copy `Backend/.env.example` to `Backend/.env`, set `DB_PASSWORD=bookhaven_local_dev_only` for this compose database, and set a private random `JWT_SECRET` of at least 32 characters. Then run:

```powershell
cd Backend
npm ci
npm run migrate
npm run dev
```

The API is at `http://localhost:3000/api/v1`; health endpoints are `/health/live` and `/health/ready`.

### Start the frontend
In another PowerShell window, run:

```powershell
cd frontend
npm ci
npm start
```

Open `http://localhost:4200`. The local frontend API URL is configured in `frontend/src/environments/environment.ts`.

## Included screens
- Storefront: home, catalogue/search/filter/sort, book details, cart, sign-in, account, author and publisher discovery
- Admin: dashboard, books, orders, inventory and customers
- Responsive header/footer, reusable product cards, badges, rating, skeleton/loading and empty states

## Demo behaviour vs production requirements
Catalog and master data are read from the API. Seed data is for local development only; do not run `npm run seed` against production because the seed script replaces application data. Configure shipping/tax, payment provider, notification, backups, and operational procedures before production. Do not store card details in this application.

## Project structure
```text
bookhaven/
  frontend/  Angular standalone storefront + admin
  Backend/   Express API + MySQL access
  docker-compose.yml
```

## Route map

| Route | Screen |
|---|---|
| `/` | Editorial home |
| `/books` and `/search` | Searchable catalogue with filters and sorting |
| `/books/:slug` | Book detail and related titles |
| `/cart` | Reactive shopping bag |
| `/checkout` | Address selection and checkout through the API |
| `/sign-in` | Customer and administrator sign-in |
| `/account` | Reader account landing |
| `/authors`, `/publishers` | Discovery directories |
| `/admin` | Admin dashboard |
| `/admin/books`, `/admin/catalog-masters`, `/admin/orders`, `/admin/inventory` | Protected catalog and operations tools |

## API implemented
- See `Backend/README.md` and `/api-docs` for the current API routes.

## Production status
Authentication, customer account APIs, protected admin APIs, catalog management, order checkout, and Razorpay integration are implemented. Shipping and tax configuration, automated email/SMS, returns workflow, backups, monitoring, and production payment configuration still need operational setup. See `Backend/README.md` for current production boundaries and deployment guidance.

## Configuration
Copy `Backend/.env.example` to `Backend/.env` and set local database credentials and a unique secret. Never commit real credentials.
