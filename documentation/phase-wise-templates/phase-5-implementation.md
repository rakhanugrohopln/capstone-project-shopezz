# Phase 5 (Week 5) — Project Implementation and Execution

- **Project:** ShopEZ: One-Stop Shop for Online Purchases
- **Objectives:** Execute integrated full-stack testing, verify MongoDB persistence, harden public HTTPS delivery via Nginx and Cloudflare Tunnel, capture genuine screenshots, and publish cleanly to GitHub.
- **Activities Performed:** Passed 22/22 backend Vitest + Supertest tests (including concurrent last-unit checkout and Sarah's Birthday Gift scenario) and 5/5 frontend Vitest tests; verified Docker restart persistence (`63` products, `Gold Bangle` stock `7`, rating `5.0 (1)`); verified live public Cloudflare HTTPS delivery (`https://shopez.rakhaproject.web.id`, JSON `/api/health`, strict `Host` check, CORS preflight, HTTPS `Secure` cookies, `0` broken images, `0` mixed content); captured 23+ genuine screenshots; audited & sanitized repository secrets before pushing privately to GitHub.
- **Technologies Used:** Docker Compose, Nginx 1.27, Cloudflare Tunnel, Vitest, Supertest, Playwright, Git, GitHub CLI.
- **Source Code References:** `Server/tests/api.test.js`, `Client/src/test/*.test.*`, `tests/e2e/shopez.spec.js`, `documentation/TESTING_REPORT.md`, `documentation/screenshots/`.
- **Status:** Complete.
