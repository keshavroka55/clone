# Upgrade notes

What was found in the existing system, what was changed, what was verified,
and the few decisions that are yours to make.

## 1. Architecture (unchanged)

`backend/` (Express, Prisma, PostgreSQL) and `client/` (React, Vite) keep their structure and technologies.
`mobile/` is new. **All business logic stays in the backend**; web and mobile call the same REST API and
share one database. Mobile authenticates with `Authorization: Bearer <jwt>` – the auth middleware already
accepted it, so no auth changes were needed.

## 2. Bugs found and fixed (each reproduced before fixing)

| # | Problem | Effect | Fix |
|---|---|---|---|
| 1 | `reverseEntry` set a bill to status `"PENDING"`, which is not in the `BillStatus` enum | Reversing any bill-linked credit threw HTTP 500 and rolled back | Removed the invalid update |
| 2 | Bill date filter `endDate` stopped at midnight | "Today → today" returned no bills saved with a time | Date-only end dates now cover the whole day |
| 3 | Missing/foreign bill returned HTTP 500 | Matched an old Prisma message that no longer exists | Uses error code `P2025` → 404 |
| 4 | Bill numbers computed as "last id + 1" | Two simultaneous creates (double-tap) → one failed | Creation serialised with a Postgres advisory lock |
| 5 | Two simultaneous sales could oversell | Stock check and decrement were separate steps | Conditional atomic decrement in one transaction |
| 6 | Khata credit accepted any user's `billId` | One admin could attach another admin's bill | Ownership check (404 otherwise) |
| 7 | `console.log` of request body and user on register/login; DB URL logged at start-up | Plaintext passwords, password hashes and the DB password ended up in container logs | Logging removed |
| 8 | `prisma.config.ts` imports `dotenv`, which was not a dependency | `prisma migrate deploy` fails on a clean install | `dotenv` declared in `backend/package.json` |
| 9 | Dashboard "Today's revenue" counted only the sales log | Invoices were invisible on the dashboard | Dashboard now uses bills **+** sales log (`/reports/overview`) |
| 10 | Fractional sale quantity (2.5) was accepted but stored as 2 | Revenue and stock silently disagreed | Rejected with a clear 400 (see decision B) |

## 3. New backend capabilities

* `StockAdjustment` table (additive migration `20261220100000_add_stock_adjustments`): every stock change –
  opening stock, restock, damage, count correction, sale, deleted sale – is recorded in the same transaction as the change.
  History starts at deployment; existing stock has no opening row.
* `POST /products/:id/adjust-stock`, `GET /products/:id/stock-history`, `GET /products/stock-history`.
* `GET /reports/overview` and `GET /reports/trend` – period totals, low stock, khata dues, supplier dues, best sellers.
  Day boundaries use `STORE_TIMEZONE` (default `Asia/Kathmandu`), not the server clock.
* `GET /sales?limit=` (optional, response shape unchanged).
* `docker-compose.prod.yml`: `TZ` and `STORE_TIMEZONE` set to `Asia/Kathmandu` for the API container.

## 4. Web app

* Tables collapse into labelled cards on phones (`responsive-table` + `useResponsiveTables`); touch targets and 16 px inputs on touch devices.
* Bottom navigation on phones (Home, Bills, **New bill**, Products, Khata) with a low-stock badge.
* Dashboard: combined revenue, "Needs attention" cards, 14-day chart, restock list.
* Products: low-stock filter, **Adjust stock** and **Stock history** dialogs. Sales: whole-number quantity.
* Route-level code splitting: main bundle 1,335 kB → 472 kB.

## 5. Mobile app

See `mobile/README.md`. Nine feature areas requested are all implemented against the live API.

## 6. Deploying

1. Merge and push; the existing workflow rebuilds and runs `prisma migrate deploy`.
2. **Check the migration really ran** – the workflow ends that step with `|| echo "Migrations failed, but continuing"`, so a failure is silent:
   `docker exec grocery-store-api npx prisma migrate status`. Until it is applied, the stock-history endpoints will error.
3. Build the Android app: `cd mobile && eas build -p android --profile preview`.

## 7. Verification

| Check | Result |
|---|---|
| Existing 12 migrations + new one on a clean PostgreSQL 16 | applied cleanly |
| `backend/scripts/smoke-test.mjs` (59 checks incl. concurrency, tenant isolation) | 59/59, repeated 4× |
| `mobile/scripts/api-contract-test.ts` (the app's own API layer vs live backend) | 42/42, repeated |
| Web `vite build` | passes |
| Web `tsc` | same 16 errors as before, all in unused shadcn files; none added |
| Mobile `tsc` (app + scripts) | clean |
| Mobile `expo export --platform android` (Metro + Hermes) | bundles; all 17 routes present |

**Not verified:** I could not open a browser or Android emulator here, so the web layouts and the mobile UI were
not looked at on a screen, and the app was not run on a device. Please click through both before release.

## 8. Decisions for you

**A. Bills are not connected to stock or the sales log.** `Sales.billId` exists in the schema but nothing sets it:
confirming a bill neither reduces stock nor appears in best-seller reports. I did **not** change this because it
alters live data semantics and would double count if you also log those sales by hand. Reports show the two
sources separately and add them for totals. Recommended: on *Confirm*, create sales rows with `billId` and deduct
stock (reverse on cancel/delete); reports already exclude bill-linked rows, so nothing would be counted twice.

**B. Whole-number stock.** Stock and sale quantity are integer columns, so 2.5 kg cannot be tracked. Fractions are
now rejected rather than silently rounded. If you sell by weight, change these columns to `Decimal(10,3)`
(a safe migration, but the web and mobile code must then treat them as strings).

**C. Reversing a bill's credit** keeps the bill id on the original entry (it is unique), so that bill can't be re-attached.

**D. Security items I left alone** (need your call): `/auth/register` is open, so anyone can create an admin
account (each only sees their own data; disable it if this is one shop); the DB password `admin123` is committed in
`docker-compose.prod.yml` and the workflow – rotate it and use secrets; login has no rate limit (add one only
after confirming how many proxies sit in front, or all users share one counter); bill numbers are shared across accounts.

**E. Small things:** `client/.env` sets `VITE_API_URL` but the code reads `VITE_API_BASE_URL`; there is a stray
`client/ tsconfig.json` (leading space); mobile icons are Expo placeholders.
