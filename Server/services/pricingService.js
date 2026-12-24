import { Admin, Promotion } from '../models/index.js';
import { AppError } from '../utils/helpers.js';

export async function getDeliverySettings() {
  const cfg = await Admin.findOne({ key: 'default' }).lean();
  return (
    cfg?.deliverySettings || {
      standardCost: 15000,
      expressCost: 35000,
      freeShippingThreshold: 500000,
      standardEtaDays: '3-5 business days',
      expressEtaDays: '1-2 business days',
    }
  );
}

/**
 * Evaluates a coupon/promotion code strictly on the server against MongoDB.
 * Combination rule: Product discount applies first to determine item selling price.
 * Coupon promo code applies on top of the post-product-discount order subtotal
 * and cannot reduce the product total below 0. Only one coupon code per order.
 */
export async function evaluatePromoCode(code, itemsSummary, subtotalAfterProductDiscounts) {
  if (!code || !String(code).trim()) {
    return { promo: null, discountAmount: 0, message: null };
  }
  const normalized = String(code).trim().toUpperCase();
  const now = new Date();
  const promo = await Promotion.findOne({ code: normalized, status: 'active' });
  if (!promo) {
    throw new AppError(400, 'Promo code is invalid or no longer active.', 'INVALID_PROMO');
  }
  if (now < promo.startDate || now > promo.endDate) {
    throw new AppError(400, 'This promo code has expired or is not yet active.', 'PROMO_EXPIRED');
  }
  if (promo.usageLimit !== null && promo.usedCount >= promo.usageLimit) {
    throw new AppError(400, 'This promo code has reached its usage limit.', 'PROMO_LIMIT_REACHED');
  }
  if (subtotalAfterProductDiscounts < promo.minPurchase) {
    throw new AppError(
      400,
      `Minimum purchase of Rp ${promo.minPurchase.toLocaleString('en-US')} is required for code ${normalized}.`,
      'PROMO_MIN_PURCHASE'
    );
  }

  let eligibleTotal = subtotalAfterProductDiscounts;
  if (promo.type === 'product' && promo.targetProductIds.length > 0) {
    const allowed = new Set(promo.targetProductIds.map(String));
    eligibleTotal = itemsSummary
      .filter((it) => allowed.has(String(it.productId)))
      .reduce((acc, it) => acc + it.lineTotal, 0);
  } else if (promo.type === 'category' && promo.targetCategoryIds.length > 0) {
    const allowed = new Set(promo.targetCategoryIds.map(String));
    eligibleTotal = itemsSummary
      .filter((it) => allowed.has(String(it.categoryId)))
      .reduce((acc, it) => acc + it.lineTotal, 0);
  }

  if (eligibleTotal <= 0) {
    throw new AppError(400, 'This promo code does not apply to the items in your order.', 'PROMO_NOT_APPLICABLE');
  }

  let discount = 0;
  if (promo.discountType === 'percentage') {
    discount = Math.round(eligibleTotal * (Math.min(100, promo.discountValue) / 100));
  } else {
    discount = Math.round(promo.discountValue);
  }
  if (promo.maxDiscount !== null && promo.maxDiscount !== undefined) {
    discount = Math.min(discount, Math.round(promo.maxDiscount));
  }
  discount = Math.max(0, Math.min(discount, eligibleTotal));

  return {
    promo,
    discountAmount: discount,
    message: `Promo ${normalized} applied: -Rp ${discount.toLocaleString('en-US')}`,
  };
}

export function calculateShippingCost(deliveryMethod, netProductSubtotal, settings) {
  if (netProductSubtotal <= 0) return 0;
  if (deliveryMethod === 'express') {
    return Math.round(settings.expressCost ?? 35000);
  }
  const threshold = Number(settings.freeShippingThreshold ?? 500000);
  if (netProductSubtotal >= threshold) {
    return 0;
  }
  return Math.round(settings.standardCost ?? 15000);
}
