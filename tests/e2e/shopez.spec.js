import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

const SHOT_DIR = path.resolve(process.cwd(), 'documentation', 'screenshots');
fs.mkdirSync(SHOT_DIR, { recursive: true });

test.describe.serial('ShopEZ E2E Acceptance & Screenshot Suite', () => {
  let orderNumber = '';
  let accessToken = '';

  test('1. Storefront Homepage loads with zero broken images, zero console errors, and captures screenshot', async ({ page }) => {
    const consoleErrors = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await page.goto('/');
    await expect(page).toHaveTitle(/ShopEZ: One-Stop Shop for Online Purchases/);
    await expect(page.getByText('ShopEZ: One-Stop Shop for Online Purchases').first()).toBeVisible();
    await expect(page.getByText('Shop by Category')).toBeVisible();
    await expect(page.getByText('Recommended for You')).toBeVisible({ timeout: 15000 });
    await expect(page.getByText('Gold Bangle').first()).toBeVisible({ timeout: 15000 });
    await page.waitForTimeout(800);
    // Step-scroll through page so all lazy-loaded images trigger and finish decoding
    await page.evaluate(async () => {
      const step = 450;
      for (let y = 0; y <= document.body.scrollHeight; y += step) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 150));
      }
      window.scrollTo(0, 0);
      const imgs = Array.from(document.querySelectorAll('img'));
      await Promise.all(
        imgs.map((img) => {
          img.loading = 'eager';
          if (img.complete) return Promise.resolve();
          return new Promise((res) => {
            img.addEventListener('load', res, { once: true });
            img.addEventListener('error', res, { once: true });
            setTimeout(res, 5000);
          });
        })
      );
    });
    const broken = await page.evaluate(() => {
      const imgs = Array.from(document.querySelectorAll('img'));
      return imgs.filter((i) => !i.complete || i.naturalWidth === 0).map((i) => i.src);
    });
    expect(broken).toEqual([]);

    await page.screenshot({ path: path.join(SHOT_DIR, '01_homepage.png'), fullPage: true });
    expect(consoleErrors).toEqual([]);
  });

  test('2. Responsive UI check across 5 required viewports (no horizontal overflow)', async ({ page }) => {
    const viewports = [
      { width: 1920, height: 1080 },
      { width: 1366, height: 768 },
      { width: 1024, height: 768 },
      { width: 768, height: 1024 },
      { width: 390, height: 844 },
    ];
    for (const vp of viewports) {
      await page.setViewportSize(vp);
      await page.goto('/');
      await page.waitForTimeout(400);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1
      );
      expect(overflow, `Horizontal overflow at ${vp.width}x${vp.height}`).toBe(false);
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({ path: path.join(SHOT_DIR, '02_mobile_homepage.png'), fullPage: false });
  });

  test('3. Sarah Birthday Gift: Filter Bracelets, inspect Gold Bangle, add to cart, compare & checkout', async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.goto('/products?category=fashion-accessories&subcategory=Bracelets');
    await expect(page.getByText('Gold Bangle').first()).toBeVisible();
    await page.screenshot({ path: path.join(SHOT_DIR, '03_products_bracelets.png'), fullPage: true });

    // Open Gold Bangle details
    await page.getByRole('link', { name: 'Gold Bangle' }).first().click();
    await expect(page.getByRole('heading', { name: 'Gold Bangle', exact: true })).toBeVisible({ timeout: 15000 });
    await expect(page.getByText('Rp 280,000').first()).toBeVisible({ timeout: 15000 });
    await expect(page.getByText('Rp 350,000').first()).toBeVisible({ timeout: 15000 });
    await page.screenshot({ path: path.join(SHOT_DIR, '04_product_detail_gold_bangle.png'), fullPage: true });

    // Add to Cart
    await page.getByRole('button', { name: /Add to Cart/i }).click();
    await expect(page.getByTestId('cart-badge')).toHaveText('1');

    // View Cart
    await page.goto('/cart');
    await expect(page.getByText('Price Details')).toBeVisible();
    await expect(page.getByText('Rp 280,000').first()).toBeVisible();
    await page.screenshot({ path: path.join(SHOT_DIR, '05_cart.png'), fullPage: true });

    // Proceed to 5-step Guest Checkout
    await page.getByRole('button', { name: 'Proceed to Checkout' }).click();
    await page.getByPlaceholder('e.g., Sarah Jenkins').fill('Sarah Jenkins');
    await page.getByPlaceholder('sarah@example.com').fill('sarah.e2e@example.com');
    await page.getByPlaceholder('+62 812 3456 7890').fill('+6281234567890');
    await page.getByRole('button', { name: 'Continue' }).click();

    await page.getByPlaceholder('e.g., Emily Parker').fill('Emily Parker');
    await page.getByPlaceholder('Street name, building number, apartment').fill('Jl. Kemang Raya No. 18');
    await page.getByPlaceholder('Jakarta', { exact: true }).fill('Jakarta');
    await page.getByPlaceholder('DKI Jakarta', { exact: true }).fill('DKI Jakarta');
    await page.getByPlaceholder('12930').fill('12730');
    await page.getByPlaceholder('e.g., Gift wrap with birthday card').fill('Birthday gift wrap for Emily');
    await page.getByRole('button', { name: 'Continue' }).click();

    // Delivery Method (Standard)
    await page.getByRole('button', { name: 'Continue' }).click();
    // Payment Method (Simulated Bank Transfer)
    await page.getByRole('button', { name: 'Continue' }).click();

    await page.screenshot({ path: path.join(SHOT_DIR, '06_checkout_review.png'), fullPage: true });
    await page.getByRole('button', { name: 'Confirm Order' }).click();

    await expect(page.getByRole('heading', { name: 'Order Confirmed!' })).toBeVisible({ timeout: 20000 });
    orderNumber = (await page.getByTestId('confirmed-order-number').textContent()).trim();
    accessToken = (await page.getByTestId('order-access-token').textContent()).trim();
    expect(orderNumber).toMatch(/^SEZ-\d{8}-\d{6}$/);
    expect(accessToken.length).toBeGreaterThan(20);
    await page.screenshot({ path: path.join(SHOT_DIR, '07_order_confirmation.png'), fullPage: true });
  });

const ADMIN_USERNAME = process.env.E2E_ADMIN_USERNAME || 'admin';
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD || '';

  test('4. Administrator Login, Dashboard, Orders, Products, Inventory, Reports', async ({ page }) => {
    test.skip(!ADMIN_PASSWORD, 'Set E2E_ADMIN_PASSWORD in your private environment to run authenticated admin E2E.');
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.goto('/admin/login');
    await expect(page.getByText('ShopEZ: One-Stop Shop for Online Purchases')).toBeVisible({ timeout: 15000 });
    await expect(page.getByText(ADMIN_PASSWORD)).toHaveCount(0); // Never display credentials as hint!
    await page.screenshot({ path: path.join(SHOT_DIR, '08_admin_login.png') });

    await page.locator('#admin-username').fill(ADMIN_USERNAME);
    await page.locator('#admin-password').fill(ADMIN_PASSWORD);
    await page.getByRole('button', { name: 'Sign In' }).click();

    await expect(page).toHaveURL(/\/admin\/dashboard/, { timeout: 15000 });
    await expect(page.getByText('Total Revenue')).toBeVisible({ timeout: 15000 });
    await expect(page.getByText('Total Inventory Value')).toBeVisible();
    await page.waitForTimeout(1000);
    await page.screenshot({ path: path.join(SHOT_DIR, '09_admin_dashboard.png'), fullPage: true });

    // Open Admin Products & capture
    await page.goto('/admin/products');
    await expect(page.getByText('Gold Bangle').first()).toBeVisible();
    await page.screenshot({ path: path.join(SHOT_DIR, '10_admin_products.png'), fullPage: true });

    // Open Admin Inventory
    await page.goto('/admin/inventory');
    await expect(page.getByText('Recent Inventory Movement History')).toBeVisible();
    await page.screenshot({ path: path.join(SHOT_DIR, '11_admin_inventory.png'), fullPage: true });

    // Process Sarah's Order through to Delivered & Paid
    await page.goto('/admin/orders');
    await expect(page.getByText(orderNumber)).toBeVisible();
    await page.screenshot({ path: path.join(SHOT_DIR, '12_admin_orders.png'), fullPage: true });

    await page.getByRole('link', { name: orderNumber }).click();
    await expect(page.getByRole('heading', { name: orderNumber })).toBeVisible();

    for (const status of ['Confirmed', 'Processing', 'Packed', 'Shipped', 'Out for Delivery', 'Delivered']) {
      await page.locator('select').first().selectOption(status);
      if (status === 'Shipped') {
        await page.getByPlaceholder('Courier name (e.g., JNE Express)').fill('JNE Express');
        await page.getByPlaceholder('Tracking number').fill('JNE-SEZ-202612');
      }
      await page.getByRole('button', { name: 'Update Order Status' }).click();
      await page.waitForTimeout(350);
    }
    await page.locator('select').last().selectOption('paid');
    await page.getByRole('button', { name: 'Update Payment Status' }).click();
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(SHOT_DIR, '13_admin_order_detail.png'), fullPage: true });

    // Sales Report
    await page.goto('/admin/reports/sales');
    await expect(page.getByText('Sales Performance Report')).toBeVisible();
    await page.screenshot({ path: path.join(SHOT_DIR, '14_admin_sales_report.png'), fullPage: true });
  });

  test('5. Guest Privacy Isolation + Track Order with Order Number & Access Token', async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    // Separate browser context MUST NOT see Sarah's order in My Orders
    await page.goto('/my-orders');
    await expect(page.getByText(orderNumber)).toHaveCount(0);

    // Tracking with BOTH Order Number and Private Access Token MUST succeed
    await page.goto('/track-order');
    await page.getByPlaceholder(/Order Number/).fill(orderNumber);
    await page.getByPlaceholder(/Private Order Access Token/).fill(accessToken);
    await page.getByRole('button', { name: 'Track' }).click();
    await expect(page.getByText('Delivered').first()).toBeVisible({ timeout: 15000 });
    await page.screenshot({ path: path.join(SHOT_DIR, '15_track_order.png'), fullPage: true });
  });
});
