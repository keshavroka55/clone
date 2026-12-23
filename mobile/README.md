# Grocery Store – Android app

React Native (Expo SDK 58) + TypeScript app for running the shop from a phone.
It talks to the **same backend and database** as the web app – there is no
separate server and no business logic on the device.

| | |
|---|---|
| Navigation | Expo Router (file-based, `src/app/`) |
| State | Zustand (`src/stores/`) |
| Session | JWT in `expo-secure-store` (Android Keystore) sent as `Authorization: Bearer` |
| API | `src/api/` – one typed module per backend area, single `client.ts` |

## Features

Sign in · dashboard (today / 7 days / month, low stock, khata dues, supplier dues, 14-day trend, best sellers) ·
bills (create, edit, confirm/cancel/delete, add to khata, search, status filter) ·
products (search, category and low-stock filters, add/edit, **stock adjustment with history**) ·
categories · sales log (log / delete, date ranges) · customers and **digital khata** (payments, credit,
reversals, purchase history with bill items) · bulk purchases and supplier payments ·
reports (best sellers, sales by category, monthly revenue) · store details, change password, sign out.

## Run it

```bash
cd mobile
npm install
cp .env.example .env        # set EXPO_PUBLIC_API_URL
npx expo start              # scan the QR code with Expo Go (SDK 58) on your phone
```

Against a backend on your own computer use your LAN address and allow plain HTTP
in development only:

```
EXPO_PUBLIC_API_URL=http://192.168.1.20:5000/api
EXPO_PUBLIC_ALLOW_CLEARTEXT=1
```

You can also change the server address on the login screen → *Server settings*.
Accounts are created on the web app (the mobile app is sign-in only).

## Build an installable APK

```bash
npm i -g eas-cli            # or: npx eas-cli@latest <command>
eas login
eas build -p android --profile preview      # APK you can install directly
eas build -p android --profile production   # AAB for Google Play
```

The API address for these builds is set in `eas.json` (`env.EXPO_PUBLIC_API_URL`).
Replace the placeholder icons in `assets/` with your own before publishing.

## Checks

```bash
npm run typecheck                       # app + scripts
API_URL=http://localhost:5000/api npm run test:api   # runs src/api/* against a live backend
npx expo export --platform android      # proves the app bundles
```

`test:api` registers a throw-away user – point it at a **development** database.

## Folder layout

```
src/app/         screens (Expo Router). (tabs)/ = Home, Bills, Products, Khata, More
src/api/         client.ts (auth header, envelope, 401 handling) + per-domain modules
src/stores/      Zustand stores (auth, dashboard, catalog, bills, khata, sales, bulk)
src/components/  Button, Field, Card, Sheet, Chips, pickers, BillForm, ProductForm…
src/hooks/       useFocusLoad (refresh on focus + pull-to-refresh), useDebounced
src/theme/       colours / spacing (same palette as the web app)
src/utils/       money & date formatting, confirm dialogs
scripts/         api-contract-test.ts
```

## Things worth knowing

* Money fields come from the API as **strings** (`"500.00"`); always pass them through `toNum()` / `formatMoney()`.
* Stock and sale quantities are whole numbers (the database stores integers); bill item quantities may be fractional (e.g. 2.5 kg).
* Dates are sent as `YYYY-MM-DD`, exactly like the web app, so both clients filter identically.
