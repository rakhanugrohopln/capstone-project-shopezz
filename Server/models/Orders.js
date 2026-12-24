import mongoose from 'mongoose';

export const ORDER_STATUSES = [
  'Pending',
  'Confirmed',
  'Processing',
  'Packed',
  'Shipped',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
  'Returned',
];

export const ORDER_TRANSITIONS = {
  Pending: ['Confirmed', 'Cancelled'],
  Confirmed: ['Processing', 'Packed', 'Cancelled'],
  Processing: ['Packed', 'Shipped', 'Cancelled'],
  Packed: ['Shipped', 'Cancelled'],
  Shipped: ['Out for Delivery', 'Delivered'],
  'Out for Delivery': ['Delivered'],
  Delivered: ['Returned'],
  Cancelled: [],
  Returned: [],
};

const orderItemSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    sku: { type: String, required: true },
    name: { type: String, required: true },
    brand: { type: String, default: '' },
    categoryName: { type: String, default: '' },
    image: { type: String, default: '' },
    selectedSize: { type: String, default: '' },
    selectedColor: { type: String, default: '' },
    quantity: { type: Number, required: true, min: 1 },
    costPrice: { type: Number, min: 0, default: 0 },
    originalPrice: { type: Number, required: true, min: 0 },
    discountPercentage: { type: Number, min: 0, default: 0 },
    unitPrice: { type: Number, required: true, min: 0 },
    lineDiscount: { type: Number, min: 0, default: 0 },
    lineTotal: { type: Number, required: true, min: 0 },
    reviewed: { type: Boolean, default: false },
  },
  { _id: true }
);

const statusHistorySchema = new mongoose.Schema(
  {
    status: { type: String, enum: ORDER_STATUSES, required: true },
    note: { type: String, default: '' },
    changedBy: { type: String, default: 'system' },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const ordersSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true, trim: true },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
    guestSessionReference: { type: String, required: true, index: true },
    idempotencyKey: { type: String, trim: true, default: undefined },
    customerSnapshot: {
      name: { type: String, required: true },
      email: { type: String, required: true, lowercase: true },
      phone: { type: String, required: true },
    },
    items: {
      type: [orderItemSchema],
      validate: [(v) => Array.isArray(v) && v.length > 0, 'Order must contain at least one item.'],
    },
    shippingAddress: {
      recipientName: { type: String, required: true },
      street: { type: String, required: true },
      city: { type: String, required: true },
      province: { type: String, required: true },
      postalCode: { type: String, required: true },
      country: { type: String, required: true, default: 'Indonesia' },
      notes: { type: String, default: '' },
      specialRequests: { type: String, default: '' },
    },
    deliveryMethod: {
      type: String,
      enum: ['standard', 'express'],
      required: true,
      default: 'standard',
    },
    shippingCost: { type: Number, required: true, min: 0, default: 0 },
    paymentMethod: {
      type: String,
      enum: ['cod', 'bank_transfer_simulated', 'digital_wallet_simulated'],
      required: true,
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'failed', 'refunded'],
      default: 'pending',
    },
    paymentReference: { type: String, default: '' },
    subtotal: { type: Number, required: true, min: 0 },
    itemDiscount: { type: Number, required: true, min: 0, default: 0 },
    promoCode: { type: String, default: null },
    promoDiscount: { type: Number, required: true, min: 0, default: 0 },
    totalDiscount: { type: Number, required: true, min: 0, default: 0 },
    refundAmount: { type: Number, min: 0, default: 0 },
    grandTotal: { type: Number, required: true, min: 0 },
    orderStatus: {
      type: String,
      enum: ORDER_STATUSES,
      default: 'Pending',
    },
    estimatedDelivery: { type: Date, default: null },
    courierName: { type: String, default: '' },
    trackingNumber: { type: String, default: '' },
    adminNotes: { type: String, default: '' },
    statusHistory: [statusHistorySchema],
    cancellationReason: { type: String, default: '' },
    cancelledAt: { type: Date, default: null },
    returnedAt: { type: Date, default: null },
    deliveredAt: { type: Date, default: null },
    paidAt: { type: Date, default: null },
    inventoryRestored: { type: Boolean, default: false },
    isSimulatedAnalytics: { type: Boolean, default: false },
    emailStatus: {
      type: String,
      enum: ['pending', 'sent', 'failed', 'not_configured'],
      default: 'pending',
    },
    emailMessage: { type: String, default: '' },
  },
  {
    timestamps: true,
    collection: 'orders',
  }
);

ordersSchema.index({ createdAt: -1 });
ordersSchema.index({ orderStatus: 1, createdAt: -1 });
ordersSchema.index({ paymentStatus: 1, createdAt: -1 });
ordersSchema.index({ customerId: 1, createdAt: -1 });
ordersSchema.index(
  { idempotencyKey: 1 },
  { unique: true, partialFilterExpression: { idempotencyKey: { $type: 'string' } } }
);

export const Orders = mongoose.models.Orders || mongoose.model('Orders', ordersSchema);
export default Orders;
