/**
 * Opt-in sample analytics seeder.
 * NOT run automatically on startup. Every created record is clearly flagged
 * with `isSimulatedAnalytics: true` so real transactions remain strictly separated.
 */
import { connectDB, disconnectDB } from '../config/db.js';
import { Orders, Customer, Product, OrderCounter } from '../models/index.js';
import { getJakartaDateKey } from '../utils/helpers.js';

async function run() {
  await connectDB();
  const exists = await Orders.countDocuments({ isSimulatedAnalytics: true });
  if (exists > 0) {
    console.log('[ShopEZ] Simulated analytics records already present. Skipping.');
    await disconnectDB();
    return;
  }

  const products = await Product.find({ status: 'active' }).limit(6).lean();
  if (products.length < 3) {
    console.log('[ShopEZ] Seed catalog products first.');
    await disconnectDB();
    return;
  }

  const sampleCust = await Customer.findOneAndUpdate(
    { email: 'analytics-sample@shopez.local' },
    {
      $setOnInsert: {
        email: 'analytics-sample@shopez.local',
        name: 'Sample Analytics Buyer',
        phone: '+628110000000',
        city: 'Jakarta',
        province: 'DKI Jakarta',
        totalOrders: 1,
        totalSpending: products[0].finalPrice,
        firstPurchaseAt: new Date(Date.now() - 3 * 86400000),
        lastPurchaseAt: new Date(Date.now() - 3 * 86400000),
        isSimulatedAnalytics: true,
      },
    },
    { upsert: true, new: true }
  );

  const dateKey = getJakartaDateKey();
  const counter = await OrderCounter.findOneAndUpdate(
    { _id: `SIM-${dateKey}` },
    { $inc: { seq: 1 } },
    { upsert: true, new: true }
  );

  await Orders.create({
    orderNumber: `SIM-${dateKey}-${String(counter.seq).padStart(6, '0')}`,
    customerId: sampleCust._id,
    guestSessionReference: 'simulated-analytics-only',
    customerSnapshot: {
      name: sampleCust.name,
      email: sampleCust.email,
      phone: sampleCust.phone,
    },
    items: [
      {
        productId: products[0]._id,
        sku: products[0].sku,
        name: products[0].name,
        brand: products[0].brand,
        categoryName: products[0].categoryName,
        image: products[0].mainImg,
        quantity: 1,
        costPrice: products[0].costPrice,
        originalPrice: products[0].originalPrice,
        discountPercentage: products[0].discountPercentage,
        unitPrice: products[0].finalPrice,
        lineDiscount: products[0].originalPrice - products[0].finalPrice,
        lineTotal: products[0].finalPrice,
      },
    ],
    shippingAddress: {
      recipientName: 'Sample Analytics Buyer',
      street: 'Sample Street 1',
      city: 'Jakarta',
      province: 'DKI Jakarta',
      postalCode: '10110',
      country: 'Indonesia',
    },
    deliveryMethod: 'standard',
    shippingCost: 15000,
    paymentMethod: 'bank_transfer_simulated',
    paymentStatus: 'paid',
    subtotal: products[0].originalPrice,
    itemDiscount: products[0].originalPrice - products[0].finalPrice,
    promoDiscount: 0,
    totalDiscount: products[0].originalPrice - products[0].finalPrice,
    grandTotal: products[0].finalPrice + 15000,
    orderStatus: 'Delivered',
    deliveredAt: new Date(Date.now() - 86400000),
    paidAt: new Date(Date.now() - 2 * 86400000),
    isSimulatedAnalytics: true,
    statusHistory: [{ status: 'Delivered', note: 'Opt-in simulated analytics record', changedBy: 'seed' }],
  });

  console.log('[ShopEZ] Created 1 opt-in simulated analytics record.');
  await disconnectDB();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
