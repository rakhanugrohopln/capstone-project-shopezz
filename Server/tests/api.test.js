import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';

// Generate ephemeral test-only credentials (never hardcoded in source control)
const TEST_ADMIN_USERNAME = process.env.TEST_ADMIN_USERNAME || 'admin';
const TEST_ADMIN_PASSWORD =
  process.env.TEST_ADMIN_PASSWORD || `shopez test ${crypto.randomBytes(4).toString('hex')}`;
const TEST_ADMIN_PASSWORD_NO_SPACE = TEST_ADMIN_PASSWORD.replace(/\s+/g, '');

// Configure isolated test environment BEFORE importing app/env
process.env.NODE_ENV = 'test';
process.env.MONGO_DB_NAME = 'shopez_test_db';
process.env.INITIAL_ADMIN_USERNAME = TEST_ADMIN_USERNAME;
process.env.INITIAL_ADMIN_PASSWORD = TEST_ADMIN_PASSWORD;
process.env.SESSION_SECRET = crypto.randomBytes(32).toString('hex');
process.env.GUEST_COOKIE_SECRET = crypto.randomBytes(32).toString('hex');
process.env.CSRF_SECRET = crypto.randomBytes(32).toString('hex');
process.env.SMTP_HOST = '';

const { connectDB, disconnectDB } = await import('../config/db.js');
const { createApp } = await import('../app.js');
const { initializeAndSeedDatabase } = await import('../scripts/seedLib.js');
const { Product, Orders, Notification, Review, User, InventoryMovement } = await import('../models/index.js');

const TEST_DB = `shopez_test_${Date.now()}`;
process.env.MONGO_DB_NAME = TEST_DB;
const TEST_URI =
  process.env.TEST_MONGO_URI || `mongodb://127.0.0.1:27017/${TEST_DB}?directConnection=true`;

let app;

async function getCsrf(agent) {
  const res = await agent.get('/api/auth/csrf');
  return res.body.csrfToken;
}

describe('ShopEZ Complete Backend Integration Tests', () => {
  beforeAll(async () => {
    await connectDB(TEST_URI);
    await initializeAndSeedDatabase();
    // Run seed a SECOND time to verify idempotency!
    await initializeAndSeedDatabase();
    app = createApp();
  }, 60000);

  afterAll(async () => {
    if (mongoose.connection.readyState === 1) {
      await mongoose.connection.db.dropDatabase();
    }
    await disconnectDB();
  });

  describe('Group E (Seed Idempotency & Health)', () => {
    it('reports healthy MongoDB connection', async () => {
      const res = await request(app).get('/api/health');
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('ok');
      expect(res.body.database).toBe('connected');
    });

    it('creates exactly 1 admin account and >= 60 unique products without duplicates', async () => {
      const adminCount = await User.countDocuments({ role: 'admin' });
      const prodCount = await Product.countDocuments();
      expect(adminCount).toBe(1);
      expect(prodCount).toBeGreaterThanOrEqual(60);

      const goldBangle = await Product.findOne({ name: 'Gold Bangle' }).lean();
      expect(goldBangle).toBeTruthy();
      expect(goldBangle.originalPrice).toBe(350000);
      expect(goldBangle.discountPercentage).toBe(20);
      expect(goldBangle.finalPrice).toBe(280000);
      expect(goldBangle.stock).toBe(8);
    });

    it('has zero fabricated orders or verified reviews on clean initialization', async () => {
      expect(await Orders.countDocuments()).toBe(0);
      expect(await Review.countDocuments()).toBe(0);
    });
  });

  describe('Group A (Administrator Authentication & Authorization)', () => {
    it('rejects unauthorized access to admin routes', async () => {
      const res = await request(app).get('/api/admin/dashboard');
      expect(res.status).toBe(401);
    });

    it('confirms public customer registration endpoint does not exist', async () => {
      const agent = request.agent(app);
      const csrf = await getCsrf(agent);
      const res = await agent
        .post('/api/auth/register')
        .set('X-CSRF-Token', csrf)
        .send({ username: 'hacker', password: 'pw' });
      expect(res.status).toBe(404);
    });

    it('rejects password without the required spaces', async () => {
      const agent = request.agent(app);
      const csrf = await getCsrf(agent);
      const res = await agent
        .post('/api/auth/login')
        .set('X-CSRF-Token', csrf)
        .send({ username: TEST_ADMIN_USERNAME, password: TEST_ADMIN_PASSWORD_NO_SPACE });
      expect(res.status).toBe(401);
    });

    it('rejects invalid username', async () => {
      const agent = request.agent(app);
      const csrf = await getCsrf(agent);
      const res = await agent
        .post('/api/auth/login')
        .set('X-CSRF-Token', csrf)
        .send({ username: 'nonexistent', password: TEST_ADMIN_PASSWORD });
      expect(res.status).toBe(401);
    });

    it('logs in cleanly preserving exact whitespace in administrator password', async () => {
      const agent = request.agent(app);
      const csrf = await getCsrf(agent);
      const res = await agent
        .post('/api/auth/login')
        .set('X-CSRF-Token', csrf)
        .send({ username: TEST_ADMIN_USERNAME, password: TEST_ADMIN_PASSWORD });
      expect(res.status).toBe(200);
      expect(res.body.user.username).toBe(TEST_ADMIN_USERNAME);

      const meRes = await agent.get('/api/auth/me');
      expect(meRes.status).toBe(200);

      const logoutRes = await agent.post('/api/auth/logout').set('X-CSRF-Token', res.body.csrfToken);
      expect(logoutRes.status).toBe(200);

      const afterLogout = await agent.get('/api/auth/me');
      expect(afterLogout.status).toBe(401);
    });
  });

  describe("Scenario: Sarah's Birthday Gift (Guest Checkout -> Delivery -> Verified Review)", () => {
    let sarahAgent;
    let otherGuestAgent;
    let adminAgent;
    let goldBangle;
    let sarahOrder;
    let sarahToken;
    let adminCsrf;

    beforeAll(() => {
      sarahAgent = request.agent(app);
      otherGuestAgent = request.agent(app);
      adminAgent = request.agent(app);
    });

    it('lets Sarah browse Fashion Accessories > Bracelets without login and find Gold Bangle', async () => {
      const res = await sarahAgent.get('/api/products?category=fashion-accessories&subcategory=Bracelets&maxPrice=400000');
      expect(res.status).toBe(200);
      goldBangle = res.body.products.find((p) => p.name === 'Gold Bangle');
      expect(goldBangle).toBeTruthy();
      expect(goldBangle.finalPrice).toBe(280000);
      expect(goldBangle.stock).toBe(8);
    });

    it('adds Gold Bangle to Sarah cart and isolates it from another guest session', async () => {
      const csrf = await getCsrf(sarahAgent);
      const addRes = await sarahAgent
        .post('/api/cart/items')
        .set('X-CSRF-Token', csrf)
        .send({ productId: String(goldBangle._id), quantity: 1, selectedSize: 'Medium (60mm)', selectedColor: 'Yellow Gold' });
      expect(addRes.status).toBe(201);
      expect(addRes.body.summary.itemCount).toBe(1);
      expect(addRes.body.summary.netSubtotal).toBe(280000);

      const otherCart = await otherGuestAgent.get('/api/cart');
      expect(otherCart.body.items.length).toBe(0);
    });

    it('places order transactionally, ignores tampered client prices, deducts stock 8 -> 7, notifies admin', async () => {
      const csrf = await getCsrf(sarahAgent);
      const orderPayload = {
        customer: { fullName: 'Sarah Jenkins', email: 'sarah@example.com', phone: '+6281234567890' },
        shippingAddress: {
          recipientName: 'Emily Parker',
          street: 'Jl. Kemang Raya No. 18',
          city: 'Jakarta',
          province: 'DKI Jakarta',
          postalCode: '12730',
          country: 'Indonesia',
          specialRequests: 'Gift wrap with birthday ribbon',
        },
        deliveryMethod: 'standard',
        paymentMethod: 'bank_transfer_simulated',
        idempotencyKey: 'sarah-birthday-idem-0001',
        // Tampered fake price field should be completely ignored by backend!
        grandTotal: 1,
      };

      const orderRes = await sarahAgent.post('/api/orders').set('X-CSRF-Token', csrf).send(orderPayload);
      expect(orderRes.status).toBe(201);
      sarahOrder = orderRes.body.order;
      sarahToken = orderRes.body.accessToken;
      expect(sarahOrder.orderNumber).toMatch(/^SEZ-\d{8}-\d{6}$/);
      expect(sarahOrder.subtotal).toBe(350000);
      expect(sarahOrder.totalDiscount).toBe(70000);
      expect(sarahOrder.shippingCost).toBe(15000);
      expect(sarahOrder.grandTotal).toBe(295000); // Rp 280,000 product + Rp 15,000 standard shipping
      expect(sarahToken).toBeTruthy();

      // Replaying same idempotencyKey MUST not create a duplicate order
      const replayRes = await sarahAgent.post('/api/orders').set('X-CSRF-Token', csrf).send(orderPayload);
      expect(replayRes.status).toBe(200);
      expect(replayRes.body.idempotentReplay).toBe(true);
      expect(await Orders.countDocuments()).toBe(1);

      const refreshed = await Product.findById(goldBangle._id).lean();
      expect(refreshed.stock).toBe(7);

      const notif = await Notification.findOne({ type: 'new_order', referenceId: String(sarahOrder._id) }).lean();
      expect(notif).toBeTruthy();

      // Cart cleared after checkout
      const cartAfter = await sarahAgent.get('/api/cart');
      expect(cartAfter.body.items.length).toBe(0);
    });

    it('protects order privacy: rejects tracking with only order number or wrong token', async () => {
      const badRes = await request(app)
        .post('/api/orders/track')
        .send({ orderNumber: sarahOrder.orderNumber, accessToken: 'wrong-token-000000000000000000' });
      expect(badRes.status).toBe(404);

      const okRes = await request(app)
        .post('/api/orders/track')
        .send({ orderNumber: sarahOrder.orderNumber, accessToken: sarahToken });
      expect(okRes.status).toBe(200);
      expect(okRes.body.order.orderNumber).toBe(sarahOrder.orderNumber);
    });

    it('rejects unverified review before delivery', async () => {
      const csrf = await getCsrf(sarahAgent);
      const res = await sarahAgent
        .post('/api/reviews')
        .set('X-CSRF-Token', csrf)
        .send({
          orderNumber: sarahOrder.orderNumber,
          productId: String(goldBangle._id),
          rating: 5,
          title: 'Early attempt',
          comment: 'Trying to review before delivery should fail.',
        });
      expect(res.status).toBe(400);
    });

    it('processes order through admin transitions, rejects invalid jump, marks paid & delivered, verifies dashboard revenue Rp 280,000 product revenue', async () => {
      adminCsrf = await getCsrf(adminAgent);
      const loginRes = await adminAgent
        .post('/api/auth/login')
        .set('X-CSRF-Token', adminCsrf)
        .send({ username: TEST_ADMIN_USERNAME, password: TEST_ADMIN_PASSWORD });
      expect(loginRes.status).toBe(200);
      adminCsrf = loginRes.body.csrfToken;

      // Invalid transition Pending -> Delivered must be rejected!
      const badTransition = await adminAgent
        .patch(`/api/admin/orders/${sarahOrder._id}/status`)
        .set('X-CSRF-Token', adminCsrf)
        .send({ status: 'Delivered' });
      expect(badTransition.status).toBe(400);

      for (const nextStatus of ['Confirmed', 'Processing', 'Packed', 'Shipped', 'Out for Delivery', 'Delivered']) {
        const res = await adminAgent
          .patch(`/api/admin/orders/${sarahOrder._id}/status`)
          .set('X-CSRF-Token', adminCsrf)
          .send({ status: nextStatus, courierName: 'JNE Express', trackingNumber: 'JNE-SEZ-9901' });
        expect(res.status).toBe(200);
      }

      const payRes = await adminAgent
        .patch(`/api/admin/orders/${sarahOrder._id}/payment`)
        .set('X-CSRF-Token', adminCsrf)
        .send({ paymentStatus: 'paid', note: 'Simulated transfer verified' });
      expect(payRes.status).toBe(200);

      const dashRes = await adminAgent.get('/api/admin/dashboard?range=last30');
      expect(dashRes.status).toBe(200);
      expect(dashRes.body.kpis.productRevenue).toBe(280000);
      expect(dashRes.body.kpis.totalRevenue).toBe(295000); // 280k + 15k shipping
      expect(dashRes.body.kpis.deliveredOrders).toBe(1);
    });

    it('allows verified review after delivery and prevents duplicate reviews', async () => {
      const csrf = await getCsrf(sarahAgent);
      const revRes = await sarahAgent
        .post('/api/reviews')
        .set('X-CSRF-Token', csrf)
        .send({
          orderNumber: sarahOrder.orderNumber,
          productId: String(goldBangle._id),
          rating: 5,
          title: 'Perfect birthday gift for Emily',
          comment: 'The gold finish looks refined and arrived beautifully gift wrapped.',
        });
      expect(revRes.status).toBe(201);
      expect(revRes.body.productStats.rating).toBe(5);
      expect(revRes.body.productStats.reviewCount).toBe(1);

      const dupRes = await sarahAgent
        .post('/api/reviews')
        .set('X-CSRF-Token', csrf)
        .send({
          orderNumber: sarahOrder.orderNumber,
          productId: String(goldBangle._id),
          rating: 4,
          title: 'Duplicate try',
          comment: 'Should be rejected because already reviewed.',
        });
      expect(dupRes.status).toBe(409);
    });
  });

  describe('Group E (Concurrency: Last Unit & Cancellation Restock)', () => {
    it('prevents overselling when two guests simultaneously purchase the last unit', async () => {
      const cat = await Product.findOne().lean();
      const scarce = await Product.create({
        sku: 'SEZ-RACE-001',
        name: 'Limited Edition Item',
        slug: 'limited-edition-race-001',
        brand: 'ShopEZ',
        categoryId: cat.categoryId,
        categoryName: cat.categoryName,
        description: 'Single unit concurrency test product.',
        originalPrice: 100000,
        costPrice: 50000,
        discountPercentage: 0,
        finalPrice: 100000,
        stock: 1,
        status: 'active',
      });

      const a1 = request.agent(app);
      const a2 = request.agent(app);
      const [c1, c2] = await Promise.all([getCsrf(a1), getCsrf(a2)]);

      const makeOrderBody = (email, key) => ({
        customer: { fullName: 'Race Buyer', email, phone: '+628111111111' },
        shippingAddress: {
          recipientName: 'Race Buyer',
          street: 'Test Street 10',
          city: 'Bandung',
          province: 'West Java',
          postalCode: '40111',
          country: 'Indonesia',
        },
        deliveryMethod: 'standard',
        paymentMethod: 'cod',
        idempotencyKey: key,
        directItems: [{ productId: String(scarce._id), quantity: 1 }],
      });

      const [r1, r2] = await Promise.all([
        a1.post('/api/orders').set('X-CSRF-Token', c1).send(makeOrderBody('r1@example.com', 'race-key-0001')),
        a2.post('/api/orders').set('X-CSRF-Token', c2).send(makeOrderBody('r2@example.com', 'race-key-0002')),
      ]);

      const statuses = [r1.status, r2.status].sort();
      expect(statuses).toEqual([201, 409]);

      const after = await Product.findById(scarce._id).lean();
      expect(after.stock).toBe(0);

      // Cancel the winning order and confirm inventory restores back to 1 exactly once
      const winner = r1.status === 201 ? { agent: a1, csrf: c1, order: r1.body.order } : { agent: a2, csrf: c2, order: r2.body.order };
      const cancelRes = await winner.agent
        .patch(`/api/orders/${winner.order._id}/cancel`)
        .set('X-CSRF-Token', winner.csrf)
        .send({ reason: 'Changed mind' });
      expect(cancelRes.status).toBe(200);
      expect((await Product.findById(scarce._id).lean()).stock).toBe(1);

      const secondCancel = await winner.agent
        .patch(`/api/orders/${winner.order._id}/cancel`)
        .set('X-CSRF-Token', winner.csrf)
        .send({ reason: 'Repeat cancel attempt' });
      expect(secondCancel.status).toBe(400);
      expect((await Product.findById(scarce._id).lean()).stock).toBe(1);
    });

    it('invalidates sessions after administrator password change', async () => {
      const a1 = request.agent(app);
      const a2 = request.agent(app);
      const c1 = await getCsrf(a1);
      const c2 = await getCsrf(a2);

      const l1 = await a1.post('/api/auth/login').set('X-CSRF-Token', c1).send({ username: TEST_ADMIN_USERNAME, password: TEST_ADMIN_PASSWORD });
      const l2 = await a2.post('/api/auth/login').set('X-CSRF-Token', c2).send({ username: TEST_ADMIN_USERNAME, password: TEST_ADMIN_PASSWORD });
      expect(l1.status).toBe(200);
      expect(l2.status).toBe(200);

      const rotated = `rotated pass ${crypto.randomBytes(6).toString('hex')}`;
      const chg = await a1
        .patch('/api/auth/change-password')
        .set('X-CSRF-Token', l1.body.csrfToken)
        .send({
          currentPassword: TEST_ADMIN_PASSWORD,
          newPassword: rotated,
          confirmPassword: rotated,
        });
      expect(chg.status).toBe(200);

      // Both old sessions must now fail!
      expect((await a1.get('/api/auth/me')).status).toBe(401);
      expect((await a2.get('/api/auth/me')).status).toBe(401);

      // Reset password back for cleanliness
      const adminDoc = await User.findOne({ username: TEST_ADMIN_USERNAME });
      adminDoc.passwordHash = await bcrypt.hash(TEST_ADMIN_PASSWORD, 10);
      adminDoc.passwordVersion = 1;
      await adminDoc.save();
    });
  });

  describe('Group B & F (Product CRUD & Report Exports)', () => {
    it('supports admin product creation, archival, restore, and CSV/Excel report export', async () => {
      const agent = request.agent(app);
      let csrf = await getCsrf(agent);
      const login = await agent.post('/api/auth/login').set('X-CSRF-Token', csrf).send({ username: TEST_ADMIN_USERNAME, password: TEST_ADMIN_PASSWORD });
      csrf = login.body.csrfToken;

      const cats = await agent.get('/api/admin/categories');
      const created = await agent
        .post('/api/admin/products')
        .set('X-CSRF-Token', csrf)
        .send({
          name: 'QA Test Lamp',
          brand: 'ShopEZ QA',
          categoryId: cats.body.categories[0]._id,
          description: 'Integration test product.',
          originalPrice: 200000,
          discountPercentage: 10,
          stock: 12,
        });
      expect(created.status).toBe(201);
      expect(created.body.product.finalPrice).toBe(180000);

      const arch = await agent.delete(`/api/admin/products/${created.body.product._id}`).set('X-CSRF-Token', csrf);
      expect(arch.status).toBe(200);
      expect(arch.body.product.status).toBe('archived');

      const rest = await agent.patch(`/api/admin/products/${created.body.product._id}/restore`).set('X-CSRF-Token', csrf);
      expect(rest.status).toBe(200);
      expect(rest.body.product.status).toBe('active');

      const csvRes = await agent.get('/api/admin/reports/sales/export?format=csv');
      expect(csvRes.status).toBe(200);
      expect(csvRes.text).toContain('ShopEZ: One-Stop Shop for Online Purchases');

      const xlsxRes = await agent.get('/api/admin/reports/inventory/export?format=xlsx');
      expect(xlsxRes.status).toBe(200);
    });
  });
});
