# Project Documentation — ShopEZ: One-Stop Shop for Online Purchases

**Author:** Rakha Nugroho  
**Project Type:** MongoDB MERN Developer Capstone Project  
**Official Title:** ShopEZ: One-Stop Shop for Online Purchases

## 1. Introduction
ShopEZ is a full-stack e-commerce web application built with MongoDB 7.0, Express.js, React 18 (Vite), Node.js 22, Nginx, and Docker Compose. It combines a no-login guest shopping storefront with a dark-theme administrator management platform.

## 2. Problem Statement & Objectives
Shoppers face cluttered catalogs, missing specs, unverified reviews, unclear discounts, and rigid account walls. Sellers face disconnected inventory and order tracking. ShopEZ solves both through:
1. Intuitive multi-device shopping without mandatory account registration.
2. Detailed product specs, variant choices, real stock tracking, and transparent IDR (`Rp`) pricing.
3. Delivered-order verified customer reviews with automatic rating recalculation.
4. Atomic checkout and oversell prevention via MongoDB replica-set (`rs0`) ACID transactions.
5. Immediate confirmation, printable/downloadable invoices, and private token-gated order tracking.
6. Comprehensive administrator tools for catalog, inventory, orders, promotions, banners, customers, analytics, and exports.

## 3. Custom Authentication Architecture (Administrator-Only)
- Public customer registration, customer login, seller registration, role dropdowns, and social logins are **excluded**.
- Exactly one initial administrator account is created idempotently from private local environment configuration (never committed to Git).
- Guest shoppers receive an HMAC-SHA256 signed HTTP-only cookie (`shopez_guest_sid`), stored strictly as a SHA-256 hash (`guestSessionReference`) in MongoDB collections.
- Tracking orders requires both `orderNumber` (`SEZ-YYYYMMDD-NNNNNN`) and a 256-bit `orderAccessToken` (stored hashed in `orderAccessTokens`).
- Password changes increment `passwordVersion` and delete active sessions in MongoDB.

## 4. Acceptance Scenario: Sarah's Birthday Gift
1. Guest visits `/` and navigates to **Fashion Accessories → Bracelets**.
2. Filters products and views **Gold Bangle** (`Rp 350,000`, `20%` discount → `Rp 280,000`, initial stock `8`).
3. Adds to cart, enters Emily's shipping address, selects **Standard Delivery** and **Simulated Bank Transfer** (clearly labeled simulated).
4. Atomic MongoDB transaction creates `SEZ-YYYYMMDD-NNNNNN`, deducts stock **`8 → 7`**, records `inventoryMovements`, creates admin notification, clears cart, sends Mailpit confirmation email, and returns private access token.
5. Administrator logs in at `/admin/login`, processes order through `Confirmed → Processing → Packed → Shipped → Out for Delivery → Delivered`, marks payment `Paid`.
6. Dashboard reflects **`Rp 280,000`** product revenue (`Rp 295,000` total incl. `Rp 15,000` shipping).
7. Sarah tracks the order with `orderNumber + accessToken` and publishes a 5-star **Verified Purchase** review (rating updates to `5.0 (1)`).

## 5. Related Documents
- [System Architecture](SYSTEM_ARCHITECTURE.md)
- [Database Design](DATABASE_DESIGN.md)
- [API Documentation](API_DOCUMENTATION.md)
- [Installation Guide](INSTALLATION_GUIDE.md)
- [Testing Report](TESTING_REPORT.md)
- [Demonstration Guide](DEMONSTRATION_GUIDE.md)
- [Phase-Wise Templates](phase-wise-templates/)
