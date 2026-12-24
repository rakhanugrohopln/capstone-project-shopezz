import mongoose from 'mongoose';

const productImageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    alt: { type: String, default: '' },
    isPrimary: { type: Boolean, default: false },
  },
  { _id: true }
);

const specificationSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, trim: true },
    value: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const variantSchema = new mongoose.Schema(
  {
    sku: { type: String, trim: true },
    size: { type: String, trim: true, default: '' },
    color: { type: String, trim: true, default: '' },
    stock: { type: Number, min: 0, default: 0 },
    priceOverride: { type: Number, min: 0, default: null },
  },
  { _id: true }
);

const productSchema = new mongoose.Schema(
  {
    sku: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    name: { type: String, required: true, trim: true, maxlength: 180 },
    slug: { type: String, required: true, trim: true, lowercase: true },
    brand: { type: String, required: true, trim: true, maxlength: 100 },
    categoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
    categoryName: { type: String, required: true, trim: true },
    subcategoryId: { type: mongoose.Schema.Types.ObjectId, default: null },
    subcategory: { type: String, trim: true, default: '' },
    shortDescription: { type: String, trim: true, default: '', maxlength: 300 },
    description: { type: String, required: true, trim: true },
    specifications: [specificationSchema],
    images: [productImageSchema],
    mainImg: { type: String, default: '' },
    carousel: [{ type: String }],
    costPrice: { type: Number, required: true, min: 0, default: 0 },
    originalPrice: { type: Number, required: true, min: 0 },
    discountPercentage: { type: Number, min: 0, max: 95, default: 0 },
    finalPrice: { type: Number, required: true, min: 0 },
    stock: { type: Number, required: true, min: 0, default: 0 },
    lowStockThreshold: { type: Number, min: 0, default: 5 },
    sizes: [{ type: String, trim: true }],
    colors: [{ type: String, trim: true }],
    variants: [variantSchema],
    gender: {
      type: String,
      enum: ['Men', 'Women', 'Unisex', 'Kids'],
      default: 'Unisex',
    },
    weightGrams: { type: Number, min: 0, default: 250 },
    rating: { type: Number, min: 0, max: 5, default: 0 },
    reviewCount: { type: Number, min: 0, default: 0 },
    soldCount: { type: Number, min: 0, default: 0 },
    viewCount: { type: Number, min: 0, default: 0 },
    isFeatured: { type: Boolean, default: false },
    isDeal: { type: Boolean, default: false },
    isRecommended: { type: Boolean, default: false },
    tags: [{ type: String, trim: true, lowercase: true }],
    status: {
      type: String,
      enum: ['active', 'draft', 'archived'],
      default: 'active',
    },
  },
  {
    timestamps: true,
    collection: 'products',
  }
);

productSchema.pre('validate', function calculateFinalPrice(next) {
  if (typeof this.originalPrice === 'number') {
    const pct = Math.max(0, Math.min(95, Number(this.discountPercentage || 0)));
    this.discountPercentage = pct;
    this.originalPrice = Math.max(0, Math.round(this.originalPrice));
    this.costPrice = Math.max(0, Math.round(this.costPrice || Math.round(this.originalPrice * 0.6)));
    this.finalPrice = Math.max(0, Math.round(this.originalPrice * (1 - pct / 100)));
  }
  if (!this.mainImg && Array.isArray(this.images) && this.images.length > 0) {
    const primary = this.images.find((i) => i.isPrimary) || this.images[0];
    this.mainImg = primary.url;
  }
  if ((!this.carousel || this.carousel.length === 0) && Array.isArray(this.images) && this.images.length > 0) {
    this.carousel = this.images.map((i) => i.url);
  }
  next();
});

productSchema.index({ status: 1, categoryId: 1, finalPrice: 1 });
productSchema.index({ status: 1, subcategory: 1, finalPrice: 1 });
productSchema.index({ status: 1, isFeatured: 1 });
productSchema.index({ status: 1, isDeal: 1, discountPercentage: -1 });
productSchema.index({ status: 1, soldCount: -1 });
productSchema.index({ status: 1, createdAt: -1 });
productSchema.index({ status: 1, brand: 1 });
productSchema.index({ status: 1, stock: 1 });
productSchema.index({ slug: 1 });
productSchema.index(
  {
    name: 'text',
    brand: 'text',
    categoryName: 'text',
    subcategory: 'text',
    shortDescription: 'text',
    description: 'text',
    tags: 'text',
  },
  {
    name: 'product_text_search',
    weights: {
      name: 10,
      brand: 6,
      tags: 5,
      subcategory: 4,
      categoryName: 3,
      shortDescription: 2,
      description: 1,
    },
  }
);

export const Product = mongoose.models.Product || mongoose.model('Product', productSchema);
export default Product;
