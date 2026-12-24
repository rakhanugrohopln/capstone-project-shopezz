import mongoose from 'mongoose';

const adminSchema = new mongoose.Schema(
  {
    key: { type: String, unique: true, default: 'default' },
    storeName: { type: String, default: 'ShopEZ' },
    officialTitle: { type: String, default: 'ShopEZ: One-Stop Shop for Online Purchases' },
    storeTagline: { type: String, default: 'Discover More. Spend Less.' },
    storeLogo: { type: String, default: '' },
    storeEmail: { type: String, default: 'support@shopez.local' },
    storePhone: { type: String, default: '+62 21 5550 1234' },
    storeAddress: { type: String, default: 'Jl. Jenderal Sudirman No. 45, Jakarta, Indonesia' },
    currency: { type: String, default: 'IDR' },
    timezone: { type: String, default: 'Asia/Jakarta' },
    categories: [{ type: mongoose.Schema.Types.Mixed }],
    banners: [{ type: mongoose.Schema.Types.Mixed }],
    inventorySettings: {
      defaultLowStockThreshold: { type: Number, default: 5 },
      trackInventoryMovements: { type: Boolean, default: true },
    },
    deliverySettings: {
      standardCost: { type: Number, default: 15000 },
      expressCost: { type: Number, default: 35000 },
      freeShippingThreshold: { type: Number, default: 500000 },
      standardEtaDays: { type: String, default: '3-5 business days' },
      expressEtaDays: { type: String, default: '1-2 business days' },
    },
    storeSettings: {
      taxRate: { type: Number, default: 0 },
      allowGuestCancellationBeforeShip: { type: Boolean, default: true },
      simulatedPaymentNotice: {
        type: String,
        default: 'Simulated payment methods are processed locally for checkout verification only. No real money is charged.',
      },
    },
  },
  {
    timestamps: true,
    collection: 'admin',
  }
);

export const Admin = mongoose.models.Admin || mongoose.model('Admin', adminSchema);
export default Admin;
