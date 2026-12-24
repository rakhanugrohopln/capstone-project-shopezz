import mongoose from 'mongoose';

const customerSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    city: { type: String, default: '' },
    province: { type: String, default: '' },
    guestSessionReferences: [{ type: String }],
    addresses: [
      {
        recipientName: String,
        street: String,
        city: String,
        province: String,
        postalCode: String,
        country: { type: String, default: 'Indonesia' },
      },
    ],
    totalOrders: { type: Number, default: 0, min: 0 },
    totalSpending: { type: Number, default: 0, min: 0 },
    firstPurchaseAt: { type: Date, default: null },
    lastPurchaseAt: { type: Date, default: null },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
    isSimulatedAnalytics: { type: Boolean, default: false },
  },
  {
    timestamps: true,
    collection: 'customers',
  }
);

customerSchema.index({ name: 'text', email: 'text', city: 'text' });
customerSchema.index({ lastPurchaseAt: -1 });
customerSchema.index({ totalSpending: -1 });

export const Customer = mongoose.models.Customer || mongoose.model('Customer', customerSchema);
export default Customer;
