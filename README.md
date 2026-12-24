# ShopEZ: One-Stop Shop for Online Purchases

![MongoDB](https://img.shields.io/badge/MongoDB-7.0-47A248?logo=mongodb&logoColor=white)
![Express.js](https://img.shields.io/badge/Express.js-4.21-000000?logo=express&logoColor=white)
![React](https://img.shields.io/badge/React-18.3-61DAFB?logo=react&logoColor=0F172A)
![Node.js](https://img.shields.io/badge/Node.js-22-339933?logo=nodedotjs&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-6.4-646CFF?logo=vite&logoColor=white)
![Docker](https://img.shields.io/badge/Docker%20Compose-rs0-2496ED?logo=docker&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-3.4-06B6D4?logo=tailwindcss&logoColor=white)

A full-stack e-commerce application built with **MongoDB, Express.js, React.js, and Node.js**, featuring product management, guest checkout, inventory management, order processing, and sales analytics.

**Author:** Rakha Nugroho  
**Project Type:** MongoDB MERN Developer Capstone Project  
**Live Application:** [https://shopez.rakhaproject.web.id](https://shopez.rakhaproject.web.id) *(verified healthy)*  
**Repository:** [https://github.com/rakhanugrohopln/capstone-project-shopezz](https://github.com/rakhanugrohopln/capstone-project-shopezz)  
**Application Language:** English  
**Default Currency:** Indonesian Rupiah (`IDR` / `Rp`)  
**Reporting Timezone:** `Asia/Jakarta`

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Problem Statement](#2-problem-statement)
3. [Project Objectives](#3-project-objectives)
4. [Key Features](#4-key-features)
5. [Technology Stack](#5-technology-stack)
6. [System Architecture](#6-system-architecture)
7. [Database Design](#7-database-design)
8. [MongoDB Collections](#8-mongodb-collections)
9. [Application Screenshots](#9-application-screenshots)
10. [Customer Shopping Workflow](#10-customer-shopping-workflow)
11. [Administrator Workflow](#11-administrator-workflow)
12. [Project Directory Structure](#12-project-directory-structure)
13. [Prerequisites](#13-prerequisites)
14. [Installation Guide](#14-installation-guide)
15. [Docker Installation](#15-docker-installation)
16. [Environment Configuration](#16-environment-configuration)
17. [Database Initialization](#17-database-initialization)
18. [Application URLs](#18-application-urls)
19. [API Documentation](#19-api-documentation)
20. [Testing and Validation](#20-testing-and-validation)
21. [Cloudflare Tunnel Configuration](#21-cloudflare-tunnel-configuration)
22. [Capstone Development Phases](#22-capstone-development-phases)
23. [Project Limitations](#23-project-limitations)
24. [Future Improvements](#24-future-improvements)
25. [Author](#25-author)

---

## 1. Project Overview

**ShopEZ: One-Stop Shop for Online Purchases** delivers two cohesive, responsive experiences inside a single containerized MERN application:

- **Customer Storefront (Light Theme — `#4F46E5`)**: Frictionless, **no-login guest shopping** with dynamic banners, 12 product departments, 63 seeded products, multi-facet server-side filtering, 4-product comparison, wishlist, persistent shopping cart, 5-step checkout, token-gated order tracking, pre-shipment cancellation, and verified post-delivery product reviews.
- **Administrator Dashboard (Dark Theme — `#0B1220`)**: Protected management suite secured by bcrypt-hashed credentials, persistent MongoDB sessions, CSRF double-submit tokens, and login rate limiting — powering full catalog CRUD, inventory movement logs, enforced order status transitions, discounts/promotions, banners, categories, customer activity, notifications, audit logs, live Recharts visualizations, and CSV/Excel/Print reports.

---

## 2. Problem Statement

Online shoppers often confront complex interfaces, fragmented product information, unverified reviews, unclear discounts, and mandatory account creation walls before making simple purchases. Meanwhile, store administrators struggle with manual stock tracking, inconsistent order state changes, delayed low-stock alerts, and disconnected analytics. ShopEZ addresses both sides through an integrated transactional platform backed by MongoDB.

---

## 3. Project Objectives

1. Provide a clean, intuitive, responsive online shopping experience across desktop, tablet, and mobile.
2. Deliver comprehensive product descriptions, technical specifications, variants, stock status, and transparent IDR pricing.
3. Enforce authentic, verified product reviews tied strictly to delivered order items.
4. Surface active discounts and backend-verified promotional codes cleanly.
5. Guarantee atomic checkout and oversell prevention using MongoDB replica-set ACID transactions.
6. Provide instant order confirmation, printable/downloadable invoices, and private token-gated order tracking.
7. Equip administrators with end-to-end management for catalog, inventory, orders, customers, promotions, banners, and analytics.
8. Compute live KPIs and exportable reports directly from MongoDB aggregation pipelines.

---

## 4. Key Features

### Storefront (Guest Access — No Registration Required)
- Dynamic promotional banner carousel managed by the administrator
- 12 product categories with subcategories and live product counts
- Global search across names, brands, categories, subcategories, SKUs, and tags
- Combined server-side filtering (category, subcategory, brand, price range, discount, rating, availability, gender, size, color), sorting, and pagination
- Transparent rule-based **Recommended for You**, **Today's Deals**, **Featured**, **Best-Selling**, **New Arrivals**, and **Recently Viewed**
- Product details with hover-zoom gallery, variant selectors, technical specifications, and verified reviews
- Persistent **Wishlist** and side-by-side **Product Comparison** (up to 4 products)
- Persistent **Shopping Cart** with Save for Later, stock enforcement, and backend-calculated Price Details
- 5-step **Guest Checkout** with idempotency keys and clearly labeled simulated payment options (`Cash on Delivery`, `Simulated Bank Transfer`, `Simulated Digital Wallet`)
- **Order Confirmation**, printable/downloadable invoices, **My Orders** (isolated per guest session), and **Track Order** (requires both Order Number and private Access Token)
- Pre-shipment order cancellation with single-execution inventory restoration

### Administrator Dashboard (Administrator-Only Authentication)
- Single administrator authentication flow (`/admin/login`) — no public customer registration, role dropdown, or social login
- 10 live MongoDB aggregation KPI cards and 8 `Asia/Jakarta` reporting date ranges
- Interactive Recharts charts (Daily Sales Trend, Monthly Revenue Trend, Inventory Availability, Sales by Category, Order Status Distribution, Top Selling Products)
- Full **Product Management** (Add, Edit, Duplicate, Archive, Restore, Multi-Image Upload, Auto-SKU, Auto-Selling-Price, CSV Export)
- **Inventory Management** (Stock In, Stock Out, Exact Adjustment, Reorder Thresholds, Low/Out-of-Stock Alerts, Movement Audit Log)
- **Order Management** with strictly validated status transitions (`Pending → Confirmed → Processing → Packed → Shipped → Out for Delivery → Delivered`, plus `Cancelled`/`Returned`)
- **Customer Management**, **Review Moderation**, **Discounts & Promotions**, **Banners**, **Categories**
- **Reports & Exports** in CSV (formula-injection hardened), Excel (`.xlsx`), and Printable PDF
- **Notifications**, **Activity Logs**, **Store Settings**, **Administrator Profile**, and **Change Password** (invalidating active MongoDB sessions)

---

## 5. Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite 6, React Router 6, Tailwind CSS 3, Axios, Lucide React, Recharts, React Hook Form, Zod, React Hot Toast |
| **Web Server / Proxy** | Nginx 1.27 (production multi-stage static hosting + reverse proxy for `/api/` and `/uploads/`) |
| **Backend** | Node.js 22, Express 4, Mongoose 8, `express-session`, `connect-mongo`, `bcryptjs`, Helmet, CORS, `express-rate-limit`, Multer, Nodemailer, ExcelJS, Zod |
| **Database** | MongoDB 7.0 configured as single-node replica set (`rs0`) for multi-document ACID transactions |
| **Email Testing** | Mailpit (local SMTP capture) |
| **Infrastructure** | Docker, Docker Compose, Cloudflare Tunnel (external HTTPS ingress) |
| **Testing** | Vitest, Supertest, Playwright (Google Chrome) |

---

## 6. System Architecture

```mermaid
flowchart LR
  Public["Public Visitor (HTTPS)"] --> CF["Cloudflare Tunnel"]
  Local["Local Visitor (HTTP :5174)"] --> Nginx["shopez-client (Nginx :5173)"]
  CF --> Nginx
  Nginx -->|"Static React SPA"| Dist["Built Assets (/usr/share/nginx/html)"]
  Nginx -->|"/api/* & /uploads/*"| API["shopez-server (Express :8000)"]
  API -->|"Mongoose ODM & ACID Transactions"| Mongo["shopez-mongodb (MongoDB 7.0 rs0 :27017)"]
  API -->|"SMTP :1025"| Mailpit["shopez-mailpit (:8025 UI)"]
  API -->|"Persistent Volume"| Uploads["shopez_product_uploads"]
```

Detailed notes: [documentation/SYSTEM_ARCHITECTURE.md](documentation/SYSTEM_ARCHITECTURE.md)

---

## 7. Database Design

```mermaid
erDiagram
  CATEGORY ||--o{ PRODUCT : classifies
  PRODUCT ||--o{ INVENTORY_MOVEMENT : logs
  PRODUCT ||--o{ REVIEW : receives
  CUSTOMER ||--o{ ORDERS : places
  ORDERS ||--|| ORDER_ACCESS_TOKEN : secured_by
  ORDERS ||--o{ REVIEW : verifies
  GUEST_SESSION ||--|| CART : owns
  GUEST_SESSION ||--|| WISHLIST : owns
  GUEST_SESSION ||--|| COMPARE_LIST : owns
  USER ||--o{ ACTIVITY_LOG : records
  PROMOTION }o--o{ PRODUCT : targets
```

Detailed schemas, indexes, transactions, and aggregation pipelines: [documentation/DATABASE_DESIGN.md](documentation/DATABASE_DESIGN.md)

---

## 8. MongoDB Collections

| Collection | Purpose |
| --- | --- |
| `users` | Single administrator account (`username`, bcrypt `passwordHash`, `passwordVersion`, `role: 'admin'`) |
| `products` | Catalog items with pricing, discounts, variants, specs, stock, thresholds, text/compound indexes |
| `orders` | Immutable order item snapshots, shipping address, payment/status history, idempotency key |
| `cart` | Guest shopping carts linked by hashed `guestSessionReference` |
| `admin` | Singleton store settings, delivery rates, currency (`IDR`), and timezone (`Asia/Jakarta`) |
| `categories` | 12 departments and nested subcategories |
| `customers` | Guest buyer records deduplicated by normalized email |
| `reviews` | Verified purchase reviews (unique per `orderId + productId`) |
| `wishlists` | Guest saved products |
| `compareLists` | Guest product comparison list (max 4 items) |
| `recentlyViewed` | Guest product viewing history |
| `promotions` | Coupon codes and campaign discounts with validity dates & usage caps |
| `banners` | Admin-managed homepage promotional banners |
| `inventoryMovements` | Complete auditable stock delta ledger |
| `notifications` | Admin alerts (new order, low/out of stock, review, cancellation, return) |
| `activityLogs` | Sanitized audit trail of admin actions (no secrets/passwords) |
| `orderAccessTokens` | SHA-256 hashes of private 256-bit order tracking tokens |
| `orderCounters` | Atomic daily sequence counters (`SEZ-YYYYMMDD-NNNNNN`) |
| `sessions` | Persistent MongoDB session storage (`connect-mongo` with TTL) |

---

## 9. Application Screenshots

All screenshots below were captured directly from the running application using Playwright and fictional customer data.

### Storefront Homepage
![ShopEZ Storefront Homepage](documentation/screenshots/01_homepage.png)

### Product Filtering (Fashion Accessories &rarr; Bracelets)
![ShopEZ Product Filtering](documentation/screenshots/03_products_bracelets.png)

### Product Details with Verified Review (Gold Bangle)
![Gold Bangle Product Details and Verified Review](documentation/screenshots/20_gold_bangle_verified_review.png)

### Shopping Cart & Product Comparison
| Shopping Cart | Side-by-Side Comparison |
| :---: | :---: |
| ![Shopping Cart](documentation/screenshots/05_cart.png) | ![Product Comparison](documentation/screenshots/18_compare.png) |

### Administrator Login & Executive Dashboard
| Administrator Login | Administrator Dashboard |
| :---: | :---: |
| ![Administrator Login](documentation/screenshots/08_admin_login.png) | ![Administrator Dashboard](documentation/screenshots/09_admin_dashboard.png) |

### All 20+ Captured Views
- [Categories](documentation/screenshots/17_categories.png) &bull; [All Products](documentation/screenshots/22_all_products.png) &bull; [Wishlist](documentation/screenshots/23_wishlist.png) &bull; [Mobile Homepage](documentation/screenshots/02_mobile_homepage.png)
- [Checkout Review](documentation/screenshots/06_checkout_review.png) &bull; [Order Confirmation](documentation/screenshots/07_order_confirmation.png) &bull; [Track Order](documentation/screenshots/15_track_order.png)
- [Admin Products](documentation/screenshots/10_admin_products.png) &bull; [Add New Product](documentation/screenshots/24_admin_add_product.png) &bull; [Inventory](documentation/screenshots/11_admin_inventory.png) &bull; [Orders](documentation/screenshots/12_admin_orders.png) &bull; [Order Details](documentation/screenshots/13_admin_order_detail.png) &bull; [Analytics](documentation/screenshots/19_admin_analytics.png) &bull; [Sales Report](documentation/screenshots/14_admin_sales_report.png) &bull; [Reviews Moderation](documentation/screenshots/21_admin_reviews.png)

---

## 10. Customer Shopping Workflow

1. Browse `/` without registering or logging in.
2. Explore **Categories**, **Today's Deals**, **Recommended for You**, or global search.
3. Combine filters (e.g., *Fashion Accessories &rarr; Bracelets*, budget, brand, gender, discount).
4. Compare up to 4 items side-by-side or save favorites to **Wishlist**.
5. Open a product page (e.g., **Gold Bangle**: `Rp 350,000`, 20% off &rarr; `Rp 280,000`, initial stock `8`), pick size/color, and add to **Cart**.
6. Complete 5-step **Guest Checkout** (Customer Info &rarr; Shipping Address &rarr; Delivery Method &rarr; Payment Method &rarr; Review & Confirm).
7. Receive instant **Order Confirmation**, printable/downloadable invoice, `SEZ-YYYYMMDD-NNNNNN` number, and private **Access Token** (also sent to Mailpit locally).
8. Track orders privately at `/track-order` or manage current-session orders at `/my-orders` (cancel before shipment or submit a **Verified Purchase** review after delivery).

---

## 11. Administrator Workflow

1. Sign in at `/admin/login` using credentials configured privately in `.env`.
2. Review KPIs, alerts, notification bell, and charts on `/admin/dashboard`.
3. Manage catalog items, upload product images, duplicate/archive/restore products, and export CSVs.
4. Process customer orders through strictly validated transitions, enter courier/tracking details, and update payment status.
5. Perform audited stock adjustments (`stock_in`, `stock_out`, `adjustment`) and monitor low/out-of-stock alerts.
6. Configure homepage banners, categories, promotional codes, store settings, and download CSV/Excel/Print reports.
7. Rotate password anytime at `/admin/change-password` (immediately invalidating all active sessions in MongoDB).

---

## 12. Project Directory Structure

```text
ShopEZ-One-Stop-Shop-for-Online-Purchases/
├── Client/                    # React 18 + Vite + Tailwind CSS + Nginx config
│   ├── nginx.conf
│   ├── vite.config.js
│   ├── public/images/         # Local banners & product photography
│   └── src/
│       ├── components/        # common, layout, products
│       ├── context/           # AuthContext, StoreContext
│       ├── pages/             # storefront, admin, authentication
│       ├── routes/            # ProtectedAdminRoute
│       ├── services/          # Axios client (relative /api + CSRF)
│       ├── styles/            # Tailwind & print CSS
│       ├── test/              # Vitest unit tests
│       └── utils/             # IDR formatting, dates, status tones
├── Server/                    # Express.js + Mongoose REST API
│   ├── config/                # env validation, MongoDB, Nodemailer
│   ├── controllers/           # Auth, Catalog, Cart, Orders, Guest, Admin, Reports
│   ├── middleware/            # Admin auth, guest session, CSRF, rate limits, Multer
│   ├── models/                # 5 core + 13 extended Mongoose schemas
│   ├── routes/                # authRoutes, storeRoutes, adminRoutes
│   ├── scripts/               # Idempotent seedLib, seed.js, opt-in seedAnalytics.js
│   ├── services/              # Transactions, pricing, analytics, exports, logs
│   ├── tests/                 # Vitest + Supertest integration suite
│   ├── uploads/               # Persistent volume mount (.gitkeep tracked)
│   └── validators/            # Zod request schemas
├── database/                  # Initialization & seed guides (backups ignored)
├── documentation/             # Full docs, phase templates, screenshots
├── scripts/                   # START-SHOPEZ.ps1 & packaging script
├── tests/e2e/                 # Playwright E2E test suite
├── compose.yaml               # Docker Compose (MongoDB rs0, init, Mailpit, Server, Client)
├── Dockerfile.client          # Multi-stage production build (Node -> Nginx)
├── Dockerfile.client.dev      # Rollback Vite dev Dockerfile
├── Dockerfile.server          # Node 22 Express API image
├── .env.example               # Safe environment variable template
├── .gitignore
├── package.json
├── START-SHOPEZ.cmd
├── STOP-SHOPEZ.cmd
├── RESTART-SHOPEZ.cmd
├── CHECK-STATUS.cmd
├── CHECK-CLOUDFLARE.cmd
├── REPAIR-SHOPEZ.cmd
├── TEST-SHOPEZ.cmd
└── BACKUP-DATABASE.cmd
```

---

## 13. Prerequisites

- **Docker Desktop** (recommended) with Docker Compose v2+, **or** Node.js 20+/22+ and MongoDB 7.0 configured as replica set `rs0`
- Modern web browser (Chrome, Edge, Firefox)
- Windows PowerShell 5.1+ (for `.cmd` / `.ps1` automation scripts)

---

## 14. Installation Guide

See the complete step-by-step guide in [documentation/INSTALLATION_GUIDE.md](documentation/INSTALLATION_GUIDE.md).

```bash
git clone https://github.com/rakhanugrohopln/capstone-project-shopezz.git
cd capstone-project-shopezz
cp .env.example .env
# Populate private SESSION_SECRET, GUEST_COOKIE_SECRET, CSRF_SECRET, INITIAL_ADMIN_USERNAME, and INITIAL_ADMIN_PASSWORD in .env
```

---

## 15. Docker Installation

```powershell
# Start full stack (MongoDB rs0, init, Mailpit, Express API, Nginx React frontend)
docker compose up -d --build

# Or use the automated Windows launcher
.\START-SHOPEZ.cmd
```

> To stop without deleting MongoDB data or uploaded media: `.\STOP-SHOPEZ.cmd` (`docker compose stop`).

---

## 16. Environment Configuration

Copy `.env.example` to `.env` (never commit `.env`). Reviewers set their own private administrator username/password and cryptographically random secrets (`SESSION_SECRET`, `GUEST_COOKIE_SECRET`, `CSRF_SECRET`). In `NODE_ENV=production`, `Server/config/env.js` aborts startup if secrets are missing/weak or if `INITIAL_ADMIN_PASSWORD` matches a weak default digest.

---

## 17. Database Initialization

When `shopez-mongodb` passes health checks, the one-shot `shopez-mongo-init` container initializes replica set `rs0`. On startup, `shopez-server` runs `Server/scripts/seedLib.js` idempotently:
- Creates the single initial administrator account only if absent (never overwrites an existing password).
- Seeds **12** categories, **3** banners, **2** active coupon campaigns, and **63** products (with zero fabricated orders or verified reviews).
- Synchronizes all Mongoose indexes.

---

## 18. Application URLs

| Service | Local URL | Live Public URL |
| --- | --- | --- |
| Customer Storefront | `http://localhost:5174` (configurable via `CLIENT_PORT`) | [https://shopez.rakhaproject.web.id](https://shopez.rakhaproject.web.id) |
| Administrator Login | `http://localhost:5174/admin/login` | [https://shopez.rakhaproject.web.id/admin/login](https://shopez.rakhaproject.web.id/admin/login) |
| Administrator Dashboard | `http://localhost:5174/admin/dashboard` | [https://shopez.rakhaproject.web.id/admin/dashboard](https://shopez.rakhaproject.web.id/admin/dashboard) |
| Backend API | `http://localhost:8000` | [https://shopez.rakhaproject.web.id/api](https://shopez.rakhaproject.web.id/api) |
| API Health Check | `http://localhost:8000/api/health` | [https://shopez.rakhaproject.web.id/api/health](https://shopez.rakhaproject.web.id/api/health) |
| Mailpit Inbox | `http://localhost:8025` | *Local only (not exposed publicly)* |

---

## 19. API Documentation

Complete endpoint reference, authentication headers, CSRF behavior, and error codes: [documentation/API_DOCUMENTATION.md](documentation/API_DOCUMENTATION.md).

---

## 20. Testing and Validation

See exact verified test runs and results in [documentation/TESTING_REPORT.md](documentation/TESTING_REPORT.md).

```powershell
npm run test:server   # Vitest + Supertest against isolated shopez_test_* DB
npm run test:client   # Vitest + React Testing Library
npm run test:e2e      # Playwright browser suite (set E2E_ADMIN_PASSWORD in env for admin E2E)
```

---

## 21. Cloudflare Tunnel Configuration

ShopEZ is configured to run behind an existing Cloudflare Tunnel targeting local origin `http://127.0.0.1:5174`:
- Nginx explicitly serves `localhost`, `127.0.0.1`, and `shopez.rakhaproject.web.id` (rejecting unknown `Host` headers with `403`).
- `Client/vite.config.js` includes the same explicit `allowedHosts` list for development mode.
- Express trusts loopback/private Docker proxies, preserves `X-Forwarded-Proto`, allows explicit trusted CORS origins, and sets `Secure` dynamically on HTTPS requests.
- No Cloudflare Tunnel tokens are stored in this repository. Use `CHECK-CLOUDFLARE.cmd` to inspect tunnel reachability safely.

---

## 22. Capstone Development Phases

- [Phase 1 — Project Setup and Configuration](documentation/phase-wise-templates/phase-1-setup.md)
- [Phase 2 — Database Development](documentation/phase-wise-templates/phase-2-database.md)
- [Phase 3 — Backend Development](documentation/phase-wise-templates/phase-3-backend.md)
- [Phase 4 — Frontend Development](documentation/phase-wise-templates/phase-4-frontend.md)
- [Phase 5 — Project Implementation and Execution](documentation/phase-wise-templates/phase-5-implementation.md)

---

## 23. Project Limitations

- Online bank transfer and digital wallet payment methods are **local simulations only**; no card details are collected and no real financial transactions occur.
- Outbound order emails use local Mailpit SMTP by default; external production SMTP requires private environment credentials.
- Product recommendations use transparent rule-based MongoDB queries rather than machine learning pipelines.
- Video recording of the walkthrough is provided as a complete 20-step script in [documentation/DEMONSTRATION_GUIDE.md](documentation/DEMONSTRATION_GUIDE.md).

---

## 24. Future Improvements

- Real payment gateway integration (sandbox/production webhooks) with PCI-compliant providers
- Transactional email provider integration (SES/Resend/Postmark)
- Socket.IO live push notifications across concurrent admin sessions
- Automated CI workflow running Vitest, build checks, and Playwright smoke tests
- Redis-backed rate limiting and multi-instance horizontal scaling

---

## 25. Author

**Rakha Nugroho**  
GitHub: [@rakhanugrohopln](https://github.com/rakhanugrohopln)  
MongoDB MERN Developer Capstone Project — *ShopEZ: One-Stop Shop for Online Purchases*
