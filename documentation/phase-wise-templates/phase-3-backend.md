# Phase 3 (Week 3) — Backend Development

- **Project:** ShopEZ: One-Stop Shop for Online Purchases
- **Objectives:** Implement MVC RESTful APIs, administrator-only authentication, guest session isolation, transactional checkout, aggregations, exports, and error handling.
- **Activities Performed:** Built Express app with Helmet, explicit CORS, `trust proxy`, `express-session` (`connect-mongo`), dynamic HTTPS-aware `Secure` cookies, HMAC-signed guest sessions, CSRF double-submit protection, rate limiting, Multer uploads, Zod validation, transactional `orderService.js` (atomic stock decrement, idempotency keys, single-execution restock), `pricingService.js`, `analyticsService.js`, and CSV/Excel report exports.
- **Technologies Used:** Node.js 22, Express 4, Mongoose 8, Zod, Nodemailer, Multer, ExcelJS.
- **Source Code References:** `Server/app.js`, `Server/server.js`, `Server/controllers/*.js`, `Server/services/*.js`, `Server/middleware/*.js`, `Server/routes/*.js`, `documentation/API_DOCUMENTATION.md`.
- **Status:** Complete.
