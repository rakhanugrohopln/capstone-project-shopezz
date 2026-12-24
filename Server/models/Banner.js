import mongoose from 'mongoose';

const bannerSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    subtitle: { type: String, default: '' },
    description: { type: String, default: '' },
    badgeText: { type: String, default: '' },
    buttonText: { type: String, default: 'Shop Now' },
    destinationLink: { type: String, default: '/products' },
    image: { type: String, required: true },
    textPosition: { type: String, enum: ['left', 'right'], default: 'right' },
    displayOrder: { type: Number, default: 0 },
    startDate: { type: Date, default: null },
    endDate: { type: Date, default: null },
    isActive: { type: Boolean, default: true },
  },
  {
    timestamps: true,
    collection: 'banners',
  }
);

bannerSchema.index({ isActive: 1, displayOrder: 1 });

export const Banner = mongoose.models.Banner || mongoose.model('Banner', bannerSchema);
export default Banner;
