# Installation & Deployment Guide — ShopEZ

## Option 1: Docker Compose (Recommended)

1. Install and start **Docker Desktop**.
2. Clone the repository and enter the project folder:
   ```powershell
   git clone https://github.com/rakhanugrohopln/capstone-project-shopezz.git
   cd capstone-project-shopezz
   ```
3. Copy `.env.example` to `.env` and populate private values:
   - Generate strong random hex values for `SESSION_SECRET`, `GUEST_COOKIE_SECRET`, and `CSRF_SECRET`.
   - Set `INITIAL_ADMIN_USERNAME` and `INITIAL_ADMIN_PASSWORD` privately (never commit `.env`).
4. Start the stack:
   ```powershell
   .\START-SHOPEZ.cmd
   ```
   (Or run `docker compose up -d --build`.)
5. Verify health checks:
   - Storefront: `http://localhost:5174` (or `CLIENT_PORT` from `.env`)
   - Admin Login: `http://localhost:5174/admin/login`
   - API Health: `http://localhost:8000/api/health`
   - Mailpit Inbox: `http://localhost:8025`

## Option 2: Local Node.js Development (Without Docker)
1. Run MongoDB 7.0 locally as single-node replica set (`mongod --replSet rs0`).
2. Copy `.env.example` to `Server/.env` and set `MONGO_URI=mongodb://127.0.0.1:27017/shopez_db?directConnection=true` plus private secrets and admin credentials.
3. Install dependencies, seed idempotently, and start dev servers:
   ```powershell
   npm run install:all
   npm run seed
   npm run dev:server
   npm run dev:client
   ```

## Windows Utility Scripts
- `START-SHOPEZ.cmd` — detects port conflicts, prompts securely if `.env` is missing, builds/starts containers, waits for health checks.
- `STOP-SHOPEZ.cmd` — stops containers cleanly without removing volumes or uploaded images.
- `RESTART-SHOPEZ.cmd` — restarts services without rebuilding.
- `REPAIR-SHOPEZ.cmd` — validates `compose.yaml`, rebuilds server/client cleanly, runs status check.
- `CHECK-STATUS.cmd` — checks Docker containers, local HTTP/proxy health, `cloudflared` process, and public domain reachability.
- `CHECK-CLOUDFLARE.cmd` — verifies DNS, local origin, and public HTTPS API health.
- `BACKUP-DATABASE.cmd` — creates a compressed `mongodump` archive inside `database/backup/` (gitignored).
- `TEST-SHOPEZ.cmd` — runs backend, frontend, and Playwright test suites.
