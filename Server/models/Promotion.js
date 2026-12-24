import mongoose from 'mongoose';

const promotionSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    code: { type: String, trim: true, uppercase: true, default: undefined },
    description: { type: String, default: '' },
    type: {
      type: String,
      enum: ['product', 'category', 'coupon'],
      required: true,
      default: 'coupon',
    },
    discountType: {
      type: String,
      enum: ['percentage', 'fixed'],
      required: true,
      default: 'percentage',
    },
    discountValue: { type: Number, required: true, min: 0 },
    targetProductIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product' }],
    targetCategoryIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Category' }],
    minPurchase: { type: Number, min: 0, default: 0 },
    maxDiscount: { type: Number, min: 0, default: null },
    usageLimit: { type: Number, min: 1, default: null },
    usedCount: { type: Number, min: 0, default: 0 },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
  },
  {
    timestamps: true,
    collection: 'promotions',
  }
);

promotionSchema.index(
  { code: 1 },
  { unique: true, partialFilterExpression: { code: { $type: 'string' } } }
);
promotionSchema.index({ status: 1, startDate: 1, endDate: 1 });

export const Promotion = mongoose.models.Promotion || mongoose.model('Promotion', promotionSchema);
export default Promotion;
