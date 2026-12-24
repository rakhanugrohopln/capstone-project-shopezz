import {
  Wishlist,
  CompareList,
  Product,
  Review,
  Orders,
  OrderAccessToken,
  Promotion,
} from '../models/index.js';
import { AppError, asyncHandler, sha256 } from '../utils/helpers.js';
import { createNotification } from '../services/activityService.js';

export const getWishlist = asyncHandler(async (req, res) => {
  if (!req.guestSessionRef) {
    return res.json({ success: true, items: [] });
  }
  const doc = await Wishlist.findOne({ guestSessionReference: req.guestSessionRef }).lean();
  if (!doc || !doc.items?.length) {
    return res.json({ success: true, items: [] });
  }
  const ids = doc.items.map((i) => i.productId);
  const products = await Product.find({ _id: { $in: ids }, status: 'active' }).lean();
  const map = new Map(products.map((p) => [String(p._id), p]));
  const items = doc.items
    .map((i) => {
      const p = map.get(String(i.productId));
      return p ? { addedAt: i.addedAt, product: p } : null;
    })
    .filter(Boolean);

  res.json({ success: true, items });
});

export const toggleWishlist = asyncHandler(async (req, res) => {
  const guestSessionRef = req.ensureGuestSession ? req.ensureGuestSession() : req.guestSessionRef;
  const { productId } = req.params;
  const product = await Product.findOne({ _id: productId, status: 'active' }).lean();
  if (!product) {
    throw new AppError(404, 'Product not found.', 'PRODUCT_NOT_FOUND');
  }

  let doc = await Wishlist.findOne({ guestSessionReference: guestSessionRef });
  if (!doc) {
    doc = await Wishlist.create({
      guestSessionReference: guestSessionRef,
      items: [{ productId: product._id }],
    });
    return res.json({ success: true, inWishlist: true, message: `"${product.name}" saved to wishlist.` });
  }

  const idx = doc.items.findIndex((it) => String(it.productId) === String(productId));
  let inWishlist = false;
  if (idx >= 0) {
    doc.items.splice(idx, 1);
  } else {
    doc.items.unshift({ productId: product._id, addedAt: new Date() });
    inWishlist = true;
  }
  await doc.save();

  res.json({
    success: true,
    inWishlist,
    message: inWishlist
      ? `"${product.name}" saved to wishlist.`
      : `"${product.name}" removed from wishlist.`,
  });
});

export const removeFromWishlist = asyncHandler(async (req, res) => {
  if (!req.guestSessionRef) return res.json({ success: true });
  await Wishlist.updateOne(
    { guestSessionReference: req.guestSessionRef },
    { $pull: { items: { productId: req.params.productId } } }
  );
  res.json({ success: true, message: 'Removed from wishlist.' });
});

export const getCompareList = asyncHandler(async (req, res) => {
  if (!req.guestSessionRef) {
    return res.json({ success: true, products: [] });
  }
  const doc = await CompareList.findOne({ guestSessionReference: req.guestSessionRef }).lean();
  if (!doc || !doc.productIds?.length) {
    return res.json({ success: true, products: [] });
  }
  const products = await Product.find({ _id: { $in: doc.productIds }, status: 'active' }).lean();
  const map = new Map(products.map((p) => [String(p._id), p]));
  res.json({
    success: true,
    products: doc.productIds.map((id) => map.get(String(id))).filter(Boolean),
  });
});

export const addToCompare = asyncHandler(async (req, res) => {
  const guestSessionRef = req.ensureGuestSession ? req.ensureGuestSession() : req.guestSessionRef;
  const { productId } = req.params;
  const product = await Product.findOne({ _id: productId, status: 'active' }).lean();
  if (!product) throw new AppError(404, 'Product not found.', 'PRODUCT_NOT_FOUND');

  let doc = await CompareList.findOne({ guestSessionReference: guestSessionRef });
  if (!doc) {
    doc = await CompareList.create({
      guestSessionReference: guestSessionRef,
      productIds: [product._id],
    });
  } else {
    if (doc.productIds.some((id) => String(id) === String(productId))) {
      return res.json({ success: true, message: `"${product.name}" is already in comparison.`, count: doc.productIds.length });
    }
    if (doc.productIds.length >= 4) {
      throw new AppError(400, 'You can compare up to 4 products at a time. Remove one first.', 'COMPARE_LIMIT');
    }
    doc.productIds.push(product._id);
    await doc.save();
  }

  res.json({ success: true, message: `"${product.name}" added to comparison.`, count: doc.productIds.length });
});

export const removeFromCompare = asyncHandler(async (req, res) => {
  if (!req.guestSessionRef) return res.json({ success: true });
  await CompareList.updateOne(
    { guestSessionReference: req.guestSessionRef },
    { $pull: { productIds: req.params.productId } }
  );
  res.json({ success: true, message: 'Removed from comparison.' });
});

export const clearCompare = asyncHandler(async (req, res) => {
  if (!req.guestSessionRef) return res.json({ success: true });
  await CompareList.updateOne(
    { guestSessionReference: req.guestSessionRef },
    { $set: { productIds: [] } }
  );
  res.json({ success: true, message: 'Comparison list cleared.' });
});

export const submitVerifiedReview = asyncHandler(async (req, res) => {
  const { orderNumber, accessToken, productId, rating, title, comment } = req.validatedBody;
  const normalizedOrderNum = orderNumber.trim().toUpperCase();

  let order = null;
  if (accessToken && accessToken.trim()) {
    const tokenDoc = await OrderAccessToken.findOne({
      orderNumber: normalizedOrderNum,
      tokenHash: sha256(accessToken.trim()),
    }).lean();
    if (!tokenDoc) {
      throw new AppError(403, 'Order verification failed. Check your order number and access token.', 'FORBIDDEN');
    }
    order = await Orders.findById(tokenDoc.orderId);
  } else if (req.guestSessionRef) {
    order = await Orders.findOne({
      orderNumber: normalizedOrderNum,
      guestSessionReference: req.guestSessionRef,
    });
  }

  if (!order) {
    throw new AppError(
      403,
      'Only customers with a verified delivered order can submit a review for this product.',
      'UNVERIFIED_ORDER'
    );
  }

  if (order.orderStatus !== 'Delivered') {
    throw new AppError(
      400,
      'Reviews can only be submitted after the order has been marked Delivered.',
      'ORDER_NOT_DELIVERED'
    );
  }

  const orderItem = order.items.find((it) => String(it.productId) === String(productId));
  if (!orderItem) {
    throw new AppError(400, 'This product was not part of the verified order.', 'ITEM_NOT_IN_ORDER');
  }

  const existing = await Review.findOne({ orderId: order._id, productId });
  if (existing || orderItem.reviewed) {
    throw new AppError(409, 'A verified review has already been submitted for this order item.', 'DUPLICATE_REVIEW');
  }

  const review = await Review.create({
    productId,
    orderId: order._id,
    orderNumber: order.orderNumber,
    guestSessionReference: req.guestSessionRef || '',
    customerName: order.customerSnapshot.name,
    rating,
    title,
    comment,
    verifiedPurchase: true,
    status: 'published',
  });

  orderItem.reviewed = true;
  await order.save();

  // Recalculate product rating accurately from MongoDB reviews
  const stats = await Review.aggregate([
    { $match: { productId: review.productId, status: 'published' } },
    { $group: { _id: '$productId', avgRating: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  const avgRating = stats[0] ? Math.round(stats[0].avgRating * 10) / 10 : 0;
  const count = stats[0] ? stats[0].count : 0;
  await Product.updateOne({ _id: productId }, { $set: { rating: avgRating, reviewCount: count } });

  await createNotification({
    type: 'new_review',
    title: `New ${rating}-Star Verified Review`,
    message: `${order.customerSnapshot.name} reviewed "${orderItem.name}" (${order.orderNumber}).`,
    severity: 'success',
    link: '/admin/reviews',
    referenceId: review._id,
  });

  res.status(201).json({
    success: true,
    message: 'Thank you! Your verified review has been published.',
    review,
    productStats: { rating: avgRating, reviewCount: count },
  });
});

export const getActivePromotionsPublic = asyncHandler(async (_req, res) => {
  const now = new Date();
  const promos = await Promotion.find({
    status: 'active',
    type: 'coupon',
    startDate: { $lte: now },
    endDate: { $gte: now },
  })
    .select('name code description discountType discountValue minPurchase maxDiscount endDate')
    .sort({ discountValue: -1 })
    .lean();

  res.json({ success: true, promotions: promos });
});
