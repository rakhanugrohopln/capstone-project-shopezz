# Database Design — ShopEZ (`shopez_db`)

## Replica Set & ACID Transactions
MongoDB 7.0 runs as single-node replica set `rs0` (initialized once by `shopez-mongo-init`) with persistent Docker volume `shopez_mongodb_data`. Checkout, inventory deduction, order cancellation, and return restocking run inside `mongoose.startSession()` + `session.withTransaction(...)`.

## Core Capstone Models
1. **`User` (`users`)**: `username` (unique lowercase), optional sparse unique `email`, `fullName`, `passwordHash` (`select: false`, bcrypt 12 rounds), `role: 'admin'`, `isActive`, `passwordVersion`, `lastLogin`.
2. **`Product` (`products`)**: `sku` (unique uppercase), `name`, `slug`, `brand`, `categoryId` (ref `Category`), `categoryName`, `subcategory`, `shortDescription`, `description`, `specifications[]`, `images[]`, `mainImg`, `carousel[]`, `costPrice`, `originalPrice`, `discountPercentage`, `finalPrice` (auto-calculated in `pre('validate')`), `stock` (`min: 0`), `lowStockThreshold`, `sizes[]`, `colors[]`, `variants[]`, `gender`, `weightGrams`, `rating`, `reviewCount`, `soldCount`, `viewCount`, `isFeatured`, `isDeal`, `isRecommended`, `tags[]`, `status` (`active|draft|archived`).
3. **`Orders` (`orders`)**: `orderNumber` (unique `SEZ-YYYYMMDD-NNNNNN`), `customerId` (ref `Customer`), `guestSessionReference`, sparse unique `idempotencyKey`, `customerSnapshot`, immutable `items[]` snapshots, `shippingAddress`, `deliveryMethod`, `shippingCost`, `paymentMethod`, `paymentStatus`, `paymentReference`, `subtotal`, `itemDiscount`, `promoCode`, `promoDiscount`, `totalDiscount`, `refundAmount`, `grandTotal`, `orderStatus`, `trackingNumber`, `courierName`, `statusHistory[]`, `inventoryRestored` (guards single-execution restock), `emailStatus`, `emailMessage`.
4. **`Cart` (`cart`)**: unique `guestSessionReference`, `items[]` (`productId`, `quantity`, `selectedSize`, `selectedColor`, `savedForLater`).
5. **`Admin` (`admin`)**: singleton (`key: 'default'`) store metadata, `currency: 'IDR'`, `timezone: 'Asia/Jakarta'`, `deliverySettings`, `inventorySettings`, `storeSettings`.

## Extended Collections
`categories`, `customers`, `reviews` (unique index `{orderId, productId}`), `wishlists`, `compareLists`, `recentlyViewed`, `promotions` (unique sparse `code`), `banners`, `inventoryMovements`, `notifications`, `activityLogs`, `orderAccessTokens` (unique `orderId` & `tokenHash`), `orderCounters` (atomic daily counter), and `sessions` (`connect-mongo` TTL collection).

## Key Indexes
- `products`: compound indexes on `{status, categoryId, finalPrice}`, `{status, subcategory, finalPrice}`, `{status, isFeatured}`, `{status, isDeal, discountPercentage}`, `{status, soldCount}`, `{status, createdAt}`, `{status, stock}`, weighted full-text index `product_text_search`.
- `orders`: `{createdAt: -1}`, `{orderStatus, createdAt}`, `{paymentStatus, createdAt}`, `{customerId, createdAt}`, partial unique `{idempotencyKey}`.
- `users`: unique `username`, partial unique `email`.
- `reviews`: unique `{orderId, productId}`, `{productId, status, createdAt}`.

## Concurrency & Stock Consistency
Checkout executes atomic conditional updates inside the transaction:
`Product.findOneAndUpdate({ _id, status: 'active', stock: { $gte: qty } }, { $inc: { stock: -qty, soldCount: qty } }, { new: true, session })`.
If `null`, the transaction aborts with `409 Conflict`, preventing negative inventory and overselling under concurrent purchases.

## Aggregation Pipelines
- `analyticsService.js` computes revenue (paid orders minus refunds, excluding `Cancelled`/`Returned`), product revenue excl. shipping, AOV, daily & monthly trends in `Asia/Jakarta`, sales by category, order status distribution, top-selling products, and inventory valuation.
- `catalogController.js` uses `$facet` pipelines for filter facets (brands, sizes, colors, price bounds) and category product counts.
