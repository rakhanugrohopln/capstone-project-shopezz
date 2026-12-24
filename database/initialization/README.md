# Database Initialization (`shopez_db`)

ShopEZ configures MongoDB 7.0 as a single-node replica set (`rs0`) in Docker Compose so full multi-document ACID transactions work for checkout, inventory deduction, order cancellation, and return restocking.

- Docker initialization runs once via the `shopez-mongo-init` service.
- Collections, unique/compound/text indexes, the singleton `admin` store configuration, the initial local administrator account (`admin` / password from private `.env`), 12 categories, 3 promotional banners, 2 sample coupon campaigns, and 63 catalog products are created idempotently by `Server/scripts/seedLib.js`.
- Restarting containers never duplicates products or overwrites modified administrator passwords or inventory levels.
