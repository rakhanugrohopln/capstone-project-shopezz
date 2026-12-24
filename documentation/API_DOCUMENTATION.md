# API Documentation — ShopEZ

Base URL (proxied via frontend or direct backend): `/api`  
Content-Type: `application/json` (except multipart uploads & CSV/XLSX downloads)

## Security Headers & Sessions
- **Admin Auth:** HTTP-only cookie `shopez_admin_sid` backed by MongoDB `sessions`.
- **Guest Sessions:** HMAC-signed HTTP-only cookie `shopez_guest_sid` (stored hashed in MongoDB).
- **CSRF Protection:** Fetch `GET /api/auth/csrf` and pass `X-CSRF-Token` matching cookie `shopez_csrf` on `POST`/`PATCH`/`PUT`/`DELETE` requests.

## Health & Authentication
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Live server & MongoDB status JSON |
| `GET` | `/api/auth/csrf` | Public | Issues CSRF cookie & initializes guest session |
| `POST` | `/api/auth/login` | Public (rate limited) | Administrator username/password sign-in |
| `POST` | `/api/auth/logout` | Admin | Destroys MongoDB session & clears cookie |
| `GET` | `/api/auth/me` | Admin | Returns current administrator profile |
| `PATCH` | `/api/auth/change-password` | Admin | Updates password & invalidates all active sessions |

## Public Catalog & Guest Shopping
| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/store/config` | Public store settings & delivery rates |
| `GET` | `/api/homepage` | Banners, categories with counts, featured, deals, best-sellers, new arrivals, recommended, recently viewed |
| `GET` | `/api/categories` | Active departments and subcategories |
| `GET` | `/api/products` | Server-side search, multi-facet filters, sorting, pagination, facets |
| `GET` | `/api/products/:id` | Product details, specs, reviews, related/recommended products, review eligibility |
| `GET` | `/api/recommendations` | Rule-based recommendations by category, subcategory, and budget |
| `GET` | `/api/promotions/active` | Currently valid public coupon codes |
| `GET/POST/PATCH/DELETE` | `/api/cart`, `/api/cart/items`, `/api/cart/items/:id` | Guest persistent cart operations |
| `POST` | `/api/orders/preview-promo` | Server-side promo code & shipping calculation |
| `POST` | `/api/orders` | Transactional checkout with idempotency key & price recalculation |
| `GET` | `/api/orders/mine`, `/api/orders/mine/:orderNumber` | Current guest session order history |
| `POST` | `/api/orders/track` | Private order tracking (requires `orderNumber` + `accessToken`) |
| `PATCH` | `/api/orders/:id/cancel` | Guest cancellation before shipment (one-time restock) |
| `GET/POST/DELETE` | `/api/wishlist`, `/api/wishlist/:productId` | Guest wishlist |
| `GET/POST/DELETE` | `/api/compare`, `/api/compare/:productId` | Product comparison (max 4) |
| `POST` | `/api/reviews` | Verified review submission (delivered orders only, duplicate protected) |

## Administrator Endpoints (`/api/admin/*` — Strictly Protected)
- **Dashboard & Analytics:** `GET /dashboard`, `/analytics/sales`, `/analytics/products`, `/analytics/customers`, `/analytics/inventory`
- **Reports & Exports:** `GET /reports/:type`, `GET /reports/:type/export?format=csv|xlsx&range=...`
- **Media:** `POST /upload` (JPEG/PNG/WebP, max 5 MB each, up to 6 files)
- **Products:** `GET/POST /products`, `GET/PATCH/DELETE /products/:id`, `POST /products/:id/duplicate`, `PATCH /products/:id/restore`, `GET /products/export/csv`
- **Inventory:** `GET /inventory`, `POST /inventory/:id/adjust`
- **Orders:** `GET /orders`, `GET /orders/:id`, `PATCH /orders/:id/status`, `PATCH /orders/:id/payment`, `GET /orders/export/csv`
- **Catalog Config:** `GET/POST/PATCH/DELETE /categories`, `/banners`, `/promotions`
- **Customers & Reviews:** `GET /customers`, `GET /customers/:id`, `GET /reviews`, `PATCH /reviews/:id/toggle`
- **System:** `GET /notifications`, `PATCH /notifications/read-all`, `PATCH /notifications/:id/read`, `GET /activity-logs`, `GET/PATCH /settings`, `PATCH /profile`
