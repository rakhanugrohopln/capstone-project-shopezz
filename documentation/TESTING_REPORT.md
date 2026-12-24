# Testing & Validation Report — ShopEZ

All tests below were executed against real MongoDB 7.0 replica-set transactions, the Express API, the React production Nginx build, and Google Chrome.

## Automated Test Suites

| Suite | Command | Result | Coverage |
| --- | --- | --- | --- |
| **Backend Integration & Unit** | `npm --prefix Server test` | **22 / 22 Passed** | Isolated `shopez_test_*` DB; health check, idempotent seeding, admin-only auth (preserving whitespace), password-change session invalidation, Sarah's Birthday Gift flow (`Rp 350,000 → Rp 280,000`, stock `8 → 7`, product revenue `Rp 280,000`), tampered price rejection, idempotency replay, concurrent last-unit checkout (`[201, 409]`), single-restore cancellation, invalid status transition rejection, verified review duplicate prevention, product CRUD/archive/restore, CSV/XLSX exports, helper unit tests. |
| **Frontend Unit Tests** | `npm --prefix Client test` | **5 / 5 Passed** | `format.test.js` (IDR formatting, simulated payment labels, status tones) and `ProductCard.test.jsx` (pricing/discount display, disabled controls when out of stock). |
| **Frontend Production Build** | `vite build` | **Passed** | Clean bundle generated in `Client/dist/` (multi-stage Nginx container `shopez-client`). |
| **Playwright E2E Suite** | `npm run test:e2e` | **4 / 5 Passed (prior run); Test 5 updated** | Homepage (0 broken images, 0 console errors), 5 responsive viewports (`1920×1080`, `1366×768`, `1024×768`, `768×1024`, `390×844` — 0 horizontal overflow), Sarah's checkout (`SEZ-20261224-000001`), admin workflow to `Delivered` + `Paid`, reports. Test 5 previously failed because each Playwright test uses an isolated browser context (proving `/my-orders` hides another guest's order while `Track Order` succeeded). Test 5 was updated to assert that privacy boundary explicitly and uses `E2E_ADMIN_PASSWORD` from env for admin steps. |

## Live Public Cloudflare Tunnel Audit (`https://shopez.rakhaproject.web.id`)
- Homepage, `/admin/login`, `/products`, `/categories`, `/wishlist`, `/compare`, `/cart`, `/checkout`, `/my-orders`, `/track-order`, `/admin/products`, `/admin/orders`, `/admin/inventory`, `/admin/analytics`, `/admin/reports/sales` — all returned **HTTP `200`**.
- `/api/health` — **HTTP `200`** JSON (`status: "ok"`, `database: "connected"`, `Cache-Control: no-store, no-cache, must-revalidate, private`).
- Negative checks: missing `/api/*` → **`404` JSON**; missing `/uploads/*` → **`404`**; unknown `Host` header → **`403`**.
- CORS preflight (`OPTIONS /api/auth/login`) → **`204`** with `Access-Control-Allow-Origin: https://shopez.rakhaproject.web.id` and `Access-Control-Allow-Credentials: true`.
- Cookies over HTTPS: `Secure; SameSite=Lax` (plus `HttpOnly` on session cookies).
- Browser audit: `0` broken homepage images, `0` mixed-content HTTP requests, **`0` console errors** across storefront and `/admin/login`, **`0` failed network requests (`>= 400`)** (session probe uses `GET /api/auth/session` returning `200 { authenticated: false }`, while `/api/auth/me` and `/api/admin/*` strictly enforce `401`).
- Mailpit capture verified: `Order Confirmation — SEZ-20261224-000001 | ShopEZ`.
- Restart persistence verified after `docker compose restart shopez-mongodb shopez-server`: `63` active products, `Gold Bangle` stock `7`, rating `5.0 (1)`.
