import { Orders, OrderAccessToken, Cart, Product } from '../models/index.js';
import { AppError, asyncHandler, sha256 } from '../utils/helpers.js';
import { placeOrderTransactional, updateOrderStatusTransactional } from '../services/orderService.js';
import { evaluatePromoCode, calculateShippingCost, getDeliverySettings } from '../services/pricingService.js';

function sanitizeOrderForCustomer(order) {
  return {
    _id: order._id,
    orderNumber: order.orderNumber,
    customerSnapshot: order.customerSnapshot,
    items: order.items,
    shippingAddress: order.shippingAddress,
    deliveryMethod: order.deliveryMethod,
    shippingCost: order.shippingCost,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    paymentReference: order.paymentReference,
    subtotal: order.subtotal,
    itemDiscount: order.itemDiscount,
    promoCode: order.promoCode,
    promoDiscount: order.promoDiscount,
    totalDiscount: order.totalDiscount,
    refundAmount: order.refundAmount || 0,
    grandTotal: order.grandTotal,
    orderStatus: order.orderStatus,
    estimatedDelivery: order.estimatedDelivery,
    courierName: order.courierName,
    trackingNumber: order.trackingNumber,
    statusHistory: order.statusHistory,
    cancellationReason: order.cancellationReason,
    deliveredAt: order.deliveredAt,
    cancelledAt: order.cancelledAt,
    emailStatus: order.emailStatus,
    emailMessage: order.emailMessage,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
  };
}

export const previewPromo = asyncHandler(async (req, res) => {
  const { code, deliveryMethod = 'standard', directItems } = req.body || {};
  const deliverySettings = await getDeliverySettings();

  let lines = [];
  if (Array.isArray(directItems) && directItems.length > 0) {
    lines = directItems;
  } else if (req.guestSessionRef) {
    const cart = await Cart.findOne({ guestSessionReference: req.guestSessionRef }).lean();
    lines = (cart?.items || []).filter((it) => !it.savedForLater);
  }

  const prodIds = lines.map((l) => l.productId);
  const products = await Product.find({ _id: { $in: prodIds }, status: 'active' }).lean();
  const prodMap = new Map(products.map((p) => [String(p._id), p]));

  const summaryItems = [];
  let subtotalAfterProductDiscounts = 0;
  for (const l of lines) {
    const prod = prodMap.get(String(l.productId));
    if (!prod) continue;
    const lineTotal = Math.round(prod.finalPrice) * Number(l.quantity || 1);
    subtotalAfterProductDiscounts += lineTotal;
    summaryItems.push({ productId: prod._id, categoryId: prod.categoryId, lineTotal });
  }

  const result = await evaluatePromoCode(code, summaryItems, subtotalAfterProductDiscounts);
  const netAfterPromo = Math.max(0, subtotalAfterProductDiscounts - result.discountAmount);
  const shippingCost = calculateShippingCost(deliveryMethod, netAfterPromo, deliverySettings);

  res.json({
    success: true,
    promoCode: result.promo?.code || null,
    promoDiscount: result.discountAmount,
    shippingCost,
    grandTotal: netAfterPromo + shippingCost,
    message: result.message || 'Totals recalculated.',
  });
});

export const createOrder = asyncHandler(async (req, res) => {
  const guestSessionRef = req.ensureGuestSession ? req.ensureGuestSession() : req.guestSessionRef;
  const result = await placeOrderTransactional({
    payload: req.validatedBody,
    guestSessionRef,
  });

  res.status(result.idempotentReplay ? 200 : 201).json({
    success: true,
    message: result.idempotentReplay
      ? 'Order already submitted.'
      : 'Order placed successfully! Thank you for shopping with ShopEZ.',
    order: sanitizeOrderForCustomer(result.order),
    accessToken: result.accessToken,
    idempotentReplay: result.idempotentReplay,
  });
});

export const getMyOrders = asyncHandler(async (req, res) => {
  if (!req.guestSessionRef) {
    return res.json({ success: true, orders: [] });
  }
  const orders = await Orders.find({ guestSessionReference: req.guestSessionRef })
    .sort({ createdAt: -1 })
    .lean();
  res.json({
    success: true,
    orders: orders.map(sanitizeOrderForCustomer),
  });
});

export const getMyOrderByNumber = asyncHandler(async (req, res) => {
  if (!req.guestSessionRef) {
    throw new AppError(403, 'Order access denied. Use Track Order with your access token.', 'FORBIDDEN');
  }
  const order = await Orders.findOne({
    orderNumber: req.params.orderNumber.trim().toUpperCase(),
    guestSessionReference: req.guestSessionRef,
  }).lean();

  if (!order) {
    throw new AppError(404, 'Order not found in your current shopping session.', 'ORDER_NOT_FOUND');
  }

  res.json({ success: true, order: sanitizeOrderForCustomer(order) });
});

export const trackOrder = asyncHandler(async (req, res) => {
  const { orderNumber, accessToken } = req.validatedBody;
  const normalizedOrderNum = orderNumber.trim().toUpperCase();
  const tokenHash = sha256(accessToken.trim());

  const tokenDoc = await OrderAccessToken.findOne({
    orderNumber: normalizedOrderNum,
    tokenHash,
  }).lean();

  if (!tokenDoc) {
    throw new AppError(
      404,
      'Order not found or the access token does not match. Please verify both your Order Number and Access Token.',
      'INVALID_ORDER_ACCESS'
    );
  }

  const order = await Orders.findById(tokenDoc.orderId).lean();
  if (!order) {
    throw new AppError(404, 'Order not found.', 'ORDER_NOT_FOUND');
  }

  res.json({ success: true, order: sanitizeOrderForCustomer(order) });
});

export const cancelMyOrder = asyncHandler(async (req, res) => {
  if (!req.guestSessionRef) {
    throw new AppError(403, 'Order ownership verification failed.', 'FORBIDDEN');
  }
  const reason = String(req.body?.reason || 'Cancelled by guest customer.').slice(0, 300);

  const updated = await updateOrderStatusTransactional({
    orderId: req.params.id,
    newStatus: 'Cancelled',
    note: reason,
    cancellationReason: reason,
    changedBy: 'guest_customer',
    requireGuestOwnerRef: req.guestSessionRef,
  });

  res.json({
    success: true,
    message: 'Your order has been cancelled and reserved inventory has been restored.',
    order: sanitizeOrderForCustomer(updated),
  });
});
