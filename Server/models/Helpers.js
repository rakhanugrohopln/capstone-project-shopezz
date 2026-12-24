import mongoose from 'mongoose';

const orderCounterSchema = new mongoose.Schema(
  {
    _id: { type: String, required: true },
    seq: { type: Number, default: 0 },
  },
  { collection: 'orderCounters' }
);

export const OrderCounter =
  mongoose.models.OrderCounter || mongoose.model('OrderCounter', orderCounterSchema);

const recentlyViewedSchema = new mongoose.Schema(
  {
    guestSessionReference: { type: String, required: true, unique: true, index: true },
    items: [
      {
        productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
        viewedAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true, collection: 'recentlyViewed' }
);

export const RecentlyViewed =
  mongoose.models.RecentlyViewed || mongoose.model('RecentlyViewed', recentlyViewedSchema);

const compareListSchema = new mongoose.Schema(
  {
    guestSessionReference: { type: String, required: true, unique: true, index: true },
    productIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product' }],
  },
  { timestamps: true, collection: 'compareLists' }
);

export const CompareList =
  mongoose.models.CompareList || mongoose.model('CompareList', compareListSchema);
