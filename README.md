# Grocery Store Management System

A full-stack web application designed to manage day-to-day grocery store operations from a single dashboard.

It helps store owners manage **products, categories, sales, billing, customers, and khata (credit) records** in one place.

## Features

* Admin authentication and protected routes
* Product and category management
* Sales entry and analytics dashboard
* Bill creation, editing, and preview
* Customer and khata (credit) tracking
* Store profile management

## Tech Stack

* **Frontend:** React + Vite
* **Backend:** Node.js + Express + Prisma
* **Database:** PostgreSQL
* **Deployment:** Docker + Nginx

## Purpose

Built as a practical, real-world solution to simplify and organize everyday grocery store management.

## Project structure

```
backend/   Express + Prisma + PostgreSQL REST API (shared by web and mobile)
client/    React + Vite web app (responsive: desktop, tablet, phone browser)
mobile/    React Native (Expo) Android app – see mobile/README.md
deploy/    nginx config for the production image
docs/      UPGRADE_NOTES.md – findings, decisions and deployment notes
```

## Local development

```bash
# backend  (needs PostgreSQL; copy backend/.env.example to backend/.env first)
cd backend && npm install && npx prisma migrate deploy && npm run dev

# web
cd client && npm install && npm run dev

# android app
cd mobile && npm install && npx expo start
```

## Tests

```bash
# API smoke test (≈60 checks: stock history, sales, bills, khata, reports, tenant isolation, concurrency)
cd backend && node scripts/smoke-test.mjs http://localhost:5000/api

# mobile API layer against a live backend
cd mobile && API_URL=http://localhost:5000/api npm run test:api
```

Both register throw-away users – run them against a development database.

## Reports & stock API (added for web and mobile)

| Endpoint | Purpose |
|---|---|
| `GET /api/reports/overview` | today / 7-day / month totals (bills + sales log), low stock, khata dues, supplier dues, best sellers |
| `GET /api/reports/trend?days=14` | day-by-day totals for charts (max 90 days) |
| `POST /api/products/:id/adjust-stock` | restock / damage / count correction `{ change, reason?, note? }` |
| `GET /api/products/:id/stock-history` | audit trail for one product |
| `GET /api/products/stock-history` | audit trail across all products |

"Today / this week / this month" follow `STORE_TIMEZONE` (default `Asia/Kathmandu`).
# clone
