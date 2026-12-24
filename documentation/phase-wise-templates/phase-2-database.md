# Phase 2 (Week 2) — Database Development

- **Project:** ShopEZ: One-Stop Shop for Online Purchases
- **Objectives:** Design persistent MongoDB schemas, enforce indexes, configure replica-set transactions, and seed catalog data idempotently.
- **Activities Performed:** Built 5 core models (`User`, `Product`, `Orders`, `Cart`, `Admin`) and 13 extended collections; added unique/compound/weighted text indexes; configured MongoDB 7.0 replica set `rs0` via `shopez-mongo-init`; created `Server/scripts/seedLib.js` seeding 12 categories, 3 banners, 2 coupons, 1 admin account, and 63 products (including Gold Bangle at `Rp 350,000`, `20%` off → `Rp 280,000`, stock `8`). Zero fake orders or reviews created by default.
- **Technologies Used:** MongoDB 7.0 (`rs0`), Mongoose 8, `bcryptjs`.
- **Source Code References:** `Server/models/*.js`, `Server/config/db.js`, `Server/scripts/seedLib.js`, `Server/scripts/seedAnalytics.js`, `documentation/DATABASE_DESIGN.md`.
- **Status:** Complete.
