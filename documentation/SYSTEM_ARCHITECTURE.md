# System Architecture — ShopEZ

## Deployment Topology

```mermaid
flowchart LR
  Public["Public HTTPS Visitor"] --> CF["Cloudflare Tunnel"]
  Local["Local Browser (:5174)"] --> Nginx["shopez-client (Nginx 1.27 :5173)"]
  CF --> Nginx
  Nginx -->|"Static SPA + Immutable Assets"| SPA["React 18 / Vite Production Build"]
  Nginx -->|"/api/* (no-store) & /uploads/*"| API["shopez-server (Express 4 / Node 22 :8000)"]
  API -->|"Mongoose ODM & Transactions"| DB["shopez-mongodb (MongoDB 7.0 rs0 :27017)"]
  API -->|"SMTP :1025"| Mail["shopez-mailpit (:8025 Web UI)"]
  API --> Vol["shopez_product_uploads volume"]
  DB --> DBVol["shopez_mongodb_data volume"]
```

## Architectural Highlights
- **MVC Separation on Backend:** Models (`Server/models/`), Services (`Server/services/`), Controllers (`Server/controllers/`), Validators (`Server/validators/`), Middleware (`Server/middleware/`), Routes (`Server/routes/`).
- **Single-Origin Reverse Proxy:** Nginx serves the compiled React SPA and forwards `/api/` (uncached, WebSocket upgrade enabled) and `/uploads/` directly to `shopez-server:8000` over the private Docker bridge `shopez_internal`. Missing `/api` and `/uploads` paths return genuine `404` responses rather than `index.html`.
- **Trusted Proxy Security:** Express configures `trust proxy` exclusively for `['loopback', 'linklocal', 'uniquelocal']`, validates explicit CORS/CSRF origins, blocks unknown `Host` headers (`403`), and issues `Secure` cookies dynamically on HTTPS requests via `X-Forwarded-Proto`.
- **Persistent Volumes:** `shopez_mongodb_data` and `shopez_product_uploads` persist independently of container restarts and rebuilds.
- **No Exposed Internal Ports:** Database and Mailpit bind strictly to `127.0.0.1` inside Docker Compose host mappings.
