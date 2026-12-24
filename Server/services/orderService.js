import mongoose from 'mongoose';
import {
  Orders,
  Product,
  Cart,
  Customer,
  InventoryMovement,
  OrderAccessToken,
  OrderCounter,
  Promotion,
  ORDER_TRANSITIONS,
} from '../models/index.js';
import { AppError, formatRupiah, getJakartaDateKey, randomToken, sha256 } from '../utils/helpers.js';
import { calculateShippingCost, evaluatePromoCode, getDeliverySettings } from './pricingService.js';
import { createNotification } from './activityService.js';
import { sendMailSafely } from '../config/mailer.js';

async function nextOrderNumber(session) {
  const dateKey = getJakartaDateKey();
  const counterId = `SEZ-${dateKey}`;
  const doc = await OrderCounter.findOneAndUpdate(
    { _id: counterId },
    { $inc: { seq: 1 } },
    { upsert: true, new: true, session }
  );
  return `${counterId}-${String(doc.seq).padStart(6, '0')}`;
}

export async function placeOrderTransactional({
  payload,
  guestSessionRef,
}) {
  // Check idempotency BEFORE starting transaction to return existing order cleanly
  if (payload.idempotencyKey) {
    const existing = await Orders.findOne({
      idempotencyKey: payload.idempotencyKey,
      guestSessionReference: guestSessionRef,
    }).lean();
    if (existing) {
      return {
        order: existing,
        accessToken: null,
        idempotentReplay: true,
      };
    }
  }

  const deliverySettings = await getDeliverySettings();
  const rawAccessToken = randomToken(24);
  const accessTokenHash = sha256(rawAccessToken);
  const session = await mongoose.startSession();

  let createdOrder = null;
  let emailTarget = payload.customer.email.toLowerCase();

  try {
    await session.withTransaction(async () => {
      // Determine requested line items from either directItems (Buy Now) or MongoDB cart
      let requestedLines = [];
      let clearCart = false;

      if (Array.isArray(payload.directItems) && payload.directItems.length > 0) {
        requestedLines = payload.directItems;
      } else {
        const cart = await Cart.findOne({ guestSessionReference: guestSessionRef }).session(session);
        const activeItems = (cart?.items || []).filter((it) => !it.savedForLater);
        if (activeItems.length === 0) {
          throw new AppError(400, 'Your shopping cart is empty.', 'EMPTY_CART');
        }
        requestedLines = activeItems.map((it) => ({
          productId: String(it.productId),
          quantity: it.quantity,
          selectedSize: it.selectedSize || '',
          selectedColor: it.selectedColor || '',
        }));
        clearCart = true;
      }

      // Aggregate quantities per productId so simultaneous duplicate cart lines can't exceed stock
      const qtyByProduct = new Map();
      for (const line of requestedLines) {
        qtyByProduct.set(line.productId, (qtyByProduct.get(line.productId) || 0) + line.quantity);
      }

      const orderItems = [];
      let grossSubtotal = 0;
      let totalItemDiscount = 0;

      // Atomically verify & decrement inventory inside the transaction
      const decrementedProducts = new Map();

      for (const [productId, totalQty] of qtyByProduct.entries()) {
        const updated = await Product.findOneAndUpdate(
          {
            _id: productId,
            status: 'active',
            stock: { $gte: totalQty },
          },
          {
            $inc: { stock: -totalQty, soldCount: totalQty },
          },
          { new: true, session }
        );

        if (!updated) {
          const check = await Product.findById(productId).session(session).lean();
          if (!check || check.status !== 'active') {
            throw new AppError(404, 'One of the selected products is no longer available.', 'PRODUCT_UNAVAILABLE');
          }
          throw new AppError(
            409,
            `Insufficient stock for "${check.name}". Only ${check.stock} left in stock.`,
            'INSUFFICIENT_STOCK'
          );
        }

        const previousStock = updated.stock + totalQty;
        decrementedProducts.set(productId, { product: updated, previousStock, totalQty });
      }

      // Build immutable order item snapshots strictly using database prices
      for (const line of requestedLines) {
        const entry = decrementedProducts.get(line.productId);
        const prod = entry.product;
        const unitOriginal = Math.round(prod.originalPrice);
        const unitFinal = Math.round(prod.finalPrice);
        const unitDiscount = Math.max(0, unitOriginal - unitFinal);
        const qty = line.quantity;

        grossSubtotal += unitOriginal * qty;
        totalItemDiscount += unitDiscount * qty;

        orderItems.push({
          productId: prod._id,
          sku: prod.sku,
          name: prod.name,
          brand: prod.brand,
          categoryId: prod.categoryId,
          categoryName: prod.categoryName,
          image: prod.mainImg || prod.images?.[0]?.url || '',
          selectedSize: line.selectedSize || '',
          selectedColor: line.selectedColor || '',
          quantity: qty,
          costPrice: Math.round(prod.costPrice || 0),
          originalPrice: unitOriginal,
          discountPercentage: prod.discountPercentage || 0,
          unitPrice: unitFinal,
          lineDiscount: unitDiscount * qty,
          lineTotal: unitFinal * qty,
          reviewed: false,
        });
      }

      const subtotalAfterProductDiscount = Math.max(0, grossSubtotal - totalItemDiscount);

      // Evaluate optional promo code server-side
      let promoCode = null;
      let promoDiscount = 0;
      if (payload.promoCode && payload.promoCode.trim()) {
        const promoEval = await evaluatePromoCode(
          payload.promoCode,
          orderItems,
          subtotalAfterProductDiscount
        );
        if (promoEval.promo) {
          const updatedPromo = await Promotion.findOneAndUpdate(
            {
              _id: promoEval.promo._id,
              status: 'active',
              $or: [
                { usageLimit: null },
                { $expr: { $lt: ['$usedCount', '$usageLimit'] } },
              ],
            },
            { $inc: { usedCount: 1 } },
            { new: true, session }
          );
          if (!updatedPromo) {
            throw new AppError(400, 'Promo code usage limit has been reached.', 'PROMO_LIMIT_REACHED');
          }
          promoCode = updatedPromo.code;
          promoDiscount = promoEval.discountAmount;
        }
      }

      const netProductsTotal = Math.max(0, subtotalAfterProductDiscount - promoDiscount);
      const shippingCost = calculateShippingCost(
        payload.deliveryMethod,
        netProductsTotal,
        deliverySettings
      );
      const grandTotal = netProductsTotal + shippingCost;
      const totalDiscount = totalItemDiscount + promoDiscount;

      const orderNumber = await nextOrderNumber(session);

      // Upsert guest customer record (deduplicated by normalized email)
      const normalizedEmail = payload.customer.email.trim().toLowerCase();
      let customer = await Customer.findOne({ email: normalizedEmail }).session(session);
      const addressObj = {
        recipientName: payload.shippingAddress.recipientName,
        street: payload.shippingAddress.street,
        city: payload.shippingAddress.city,
        province: payload.shippingAddress.province,
        postalCode: payload.shippingAddress.postalCode,
        country: payload.shippingAddress.country || 'Indonesia',
      };

      const now = new Date();
      if (!customer) {
        const docs = await Customer.create(
          [
            {
              email: normalizedEmail,
              name: payload.customer.fullName,
              phone: payload.customer.phone,
              city: payload.shippingAddress.city,
              province: payload.shippingAddress.province,
              guestSessionReferences: [guestSessionRef],
              addresses: [addressObj],
              totalOrders: 1,
              totalSpending: grandTotal,
              firstPurchaseAt: now,
              lastPurchaseAt: now,
              status: 'active',
            },
          ],
          { session }
        );
        customer = docs[0];
      } else {
        customer.name = payload.customer.fullName;
        customer.phone = payload.customer.phone;
        customer.city = payload.shippingAddress.city;
        customer.province = payload.shippingAddress.province;
        if (!customer.guestSessionReferences.includes(guestSessionRef)) {
          customer.guestSessionReferences.push(guestSessionRef);
        }
        const alreadySaved = customer.addresses.some(
          (a) => a.street === addressObj.street && a.postalCode === addressObj.postalCode
        );
        if (!alreadySaved) {
          customer.addresses.push(addressObj);
        }
        customer.totalOrders += 1;
        customer.totalSpending += grandTotal;
        customer.lastPurchaseAt = now;
        if (!customer.firstPurchaseAt) customer.firstPurchaseAt = now;
        await customer.save({ session });
      }

      const etaDays = payload.deliveryMethod === 'express' ? 2 : 5;
      const estimatedDelivery = new Date(Date.now() + etaDays * 24 * 60 * 60 * 1000);

      // Payment status: simulated methods stay 'pending' or clearly marked awaiting confirmation / simulated settlement
      const paymentReference =
        payload.paymentMethod === 'cod'
          ? `COD-${orderNumber}`
          : payload.paymentMethod === 'bank_transfer_simulated'
            ? `SIM-BT-${orderNumber}`
            : `SIM-DW-${orderNumber}`;

      const [orderDoc] = await Orders.create(
        [
          {
            orderNumber,
            customerId: customer._id,
            guestSessionReference: guestSessionRef,
            idempotencyKey: payload.idempotencyKey || undefined,
            customerSnapshot: {
              name: payload.customer.fullName,
              email: normalizedEmail,
              phone: payload.customer.phone,
            },
            items: orderItems.map(({ categoryId, ...rest }) => rest),
            shippingAddress: {
              ...addressObj,
              notes: payload.shippingAddress.notes || '',
              specialRequests: payload.shippingAddress.specialRequests || '',
            },
            deliveryMethod: payload.deliveryMethod,
            shippingCost,
            paymentMethod: payload.paymentMethod,
            paymentStatus: 'pending',
            paymentReference,
            subtotal: grossSubtotal,
            itemDiscount: totalItemDiscount,
            promoCode,
            promoDiscount,
            totalDiscount,
            grandTotal,
            orderStatus: 'Pending',
            estimatedDelivery,
            statusHistory: [
              {
                status: 'Pending',
                note: 'Order placed by guest customer.',
                changedBy: 'customer',
                timestamp: now,
              },
            ],
            emailStatus: 'pending',
          },
        ],
        { session }
      );

      // Create hashed order access token for secure tracking
      await OrderAccessToken.create(
        [
          {
            orderId: orderDoc._id,
            orderNumber: orderDoc.orderNumber,
            tokenHash: accessTokenHash,
            guestSessionReference: guestSessionRef,
          },
        ],
        { session }
      );

      // Record inventory movements and low/out-of-stock notifications
      for (const [, entry] of decrementedProducts.entries()) {
        const prod = entry.product;
        await InventoryMovement.create(
          [
            {
              productId: prod._id,
              sku: prod.sku,
              productName: prod.name,
              movementType: 'order_deduction',
              previousStock: entry.previousStock,
              quantity: -entry.totalQty,
              updatedStock: prod.stock,
              reason: `Order placed (${orderDoc.orderNumber})`,
              orderId: orderDoc._id,
              orderNumber: orderDoc.orderNumber,
              performedBy: 'customer_checkout',
            },
          ],
          { session }
        );

        if (prod.stock === 0) {
          await createNotification(
            {
              type: 'out_of_stock',
              title: `Out of Stock: ${prod.name}`,
              message: `${prod.name} (${prod.sku}) reached 0 units after order ${orderDoc.orderNumber}.`,
              severity: 'critical',
              link: '/admin/inventory',
              referenceId: prod._id,
            },
            session
          );
        } else if (prod.stock <= prod.lowStockThreshold) {
          await createNotification(
            {
              type: 'low_stock',
              title: `Low Stock Alert: ${prod.name}`,
              message: `${prod.name} (${prod.sku}) has only ${prod.stock} unit(s) remaining.`,
              severity: 'warning',
              link: '/admin/inventory',
              referenceId: prod._id,
            },
            session
          );
        }
      }

      // Clear purchased items from guest cart while preserving saved-for-later items
      if (clearCart) {
        await Cart.updateOne(
          { guestSessionReference: guestSessionRef },
          { $pull: { items: { savedForLater: { $ne: true } } } },
          { session }
        );
      }

      // Admin new order notification
      await createNotification(
        {
          type: 'new_order',
          title: `New Order ${orderDoc.orderNumber}`,
          message: `${payload.customer.fullName} placed an order totaling ${formatRupiah(grandTotal)} (${orderItems.reduce((a, b) => a + b.quantity, 0)} item(s)).`,
          severity: 'info',
          link: `/admin/orders/${orderDoc._id}`,
          referenceId: orderDoc._id,
        },
        session
      );

      createdOrder = orderDoc;
    });
  } finally {
    await session.endSession();
  }

  // Send confirmation email outside transaction (never fails order if SMTP is unavailable)
  const itemRowsHtml = createdOrder.items
    .map(
      (i) =>
        `<tr><td style="padding:6px 8px;border-bottom:1px solid #e2e8f0">${i.name} × ${i.quantity}</td><td style="padding:6px 8px;border-bottom:1px solid #e2e8f0;text-align:right">${formatRupiah(i.lineTotal)}</td></tr>`
    )
    .join('');

  const paymentNote =
    createdOrder.paymentMethod === 'cod'
      ? 'Cash on Delivery'
      : createdOrder.paymentMethod === 'bank_transfer_simulated'
        ? 'Simulated Bank Transfer (No real payment processed)'
        : 'Simulated Digital Wallet (No real payment processed)';

  const mailResult = await sendMailSafely({
    to: emailTarget,
    subject: `Order Confirmation — ${createdOrder.orderNumber} | ShopEZ`,
    text: `Thank you for shopping at ShopEZ: One-Stop Shop for Online Purchases.\nOrder Number: ${createdOrder.orderNumber}\nTracking Access Token: ${rawAccessToken}\nPayment Method: ${paymentNote}\nGrand Total: ${formatRupiah(createdOrder.grandTotal)}`,
    html: `
      <div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;color:#0F172A">
        <div style="background:#4F46E5;color:#fff;padding:20px;border-radius:8px 8px 0 0">
          <h2 style="margin:0">ShopEZ: One-Stop Shop for Online Purchases</h2>
          <p style="margin:6px 0 0;opacity:0.9">Order Confirmation</p>
        </div>
        <div style="padding:20px;border:1px solid #e2e8f0;border-top:none;border-radius:0 0 8px 8px">
          <p>Hello ${createdOrder.customerSnapshot.name}, thank you for your order!</p>
          <p><strong>Order Number:</strong> ${createdOrder.orderNumber}<br/>
          <strong>Tracking Access Token:</strong> <code>${rawAccessToken}</code><br/>
          <strong>Payment Method:</strong> ${paymentNote}</p>
          <table style="width:100%;border-collapse:collapse;margin:12px 0">${itemRowsHtml}</table>
          <p style="text-align:right;font-size:16px"><strong>Grand Total: ${formatRupiah(createdOrder.grandTotal)}</strong></p>
          <p style="font-size:12px;color:#64748B">Keep your tracking access token private to view your order status securely.</p>
        </div>
      </div>
    `,
  });

  await Orders.updateOne(
    { _id: createdOrder._id },
    {
      $set: {
        emailStatus: mailResult.status,
        emailMessage: mailResult.sent ? 'Confirmation email sent.' : mailResult.message,
      },
    }
  );
  createdOrder.emailStatus = mailResult.status;
  createdOrder.emailMessage = mailResult.sent ? 'Confirmation email sent.' : mailResult.message;

  return {
    order: createdOrder,
    accessToken: rawAccessToken,
    idempotentReplay: false,
  };
}

/**
 * Transitions order status safely and restores inventory exactly once
 * when cancelled or returned.
 */
export async function updateOrderStatusTransactional({
  orderId,
  newStatus,
  note = '',
  changedBy = 'admin',
  trackingNumber,
  courierName,
  cancellationReason,
  requireGuestOwnerRef = null,
}) {
  const session = await mongoose.startSession();
  let updatedOrder = null;

  try {
    await session.withTransaction(async () => {
      const order = await Orders.findById(orderId).session(session);
      if (!order) {
        throw new AppError(404, 'Order not found.', 'ORDER_NOT_FOUND');
      }

      if (requireGuestOwnerRef && order.guestSessionReference !== requireGuestOwnerRef) {
        throw new AppError(403, 'You are not authorized to modify this order.', 'FORBIDDEN');
      }

      if (requireGuestOwnerRef && newStatus === 'Cancelled') {
        const cancellable = ['Pending', 'Confirmed', 'Processing', 'Packed'];
        if (!cancellable.includes(order.orderStatus)) {
          throw new AppError(
            400,
            `Orders in "${order.orderStatus}" status can no longer be cancelled by the customer.`,
            'CANNOT_CANCEL'
          );
        }
      }

      const allowedNext = ORDER_TRANSITIONS[order.orderStatus] || [];
      if (!allowedNext.includes(newStatus)) {
        throw new AppError(
          400,
          `Invalid status transition from "${order.orderStatus}" to "${newStatus}".`,
          'INVALID_TRANSITION'
        );
      }

      order.orderStatus = newStatus;
      if (trackingNumber !== undefined) order.trackingNumber = trackingNumber;
      if (courierName !== undefined) order.courierName = courierName;
      if (newStatus === 'Delivered') {
        order.deliveredAt = new Date();
      }
      if (newStatus === 'Cancelled') {
        order.cancelledAt = new Date();
        order.cancellationReason = cancellationReason || note || 'Cancelled';
        if (order.paymentStatus === 'paid') {
          order.paymentStatus = 'refunded';
          order.refundAmount = order.grandTotal;
        }
      }
      if (newStatus === 'Returned') {
        order.returnedAt = new Date();
        if (order.paymentStatus === 'paid') {
          order.paymentStatus = 'refunded';
          order.refundAmount = order.grandTotal;
        }
      }

      order.statusHistory.push({
        status: newStatus,
        note: note || cancellationReason || `Status updated to ${newStatus}.`,
        changedBy,
        timestamp: new Date(),
      });

      // Restore inventory EXACTLY ONCE on cancellation or return
      if ((newStatus === 'Cancelled' || newStatus === 'Returned') && !order.inventoryRestored) {
        for (const item of order.items) {
          const prod = await Product.findOneAndUpdate(
            { _id: item.productId },
            { $inc: { stock: item.quantity, soldCount: -item.quantity } },
            { new: true, session }
          );
          if (prod) {
            // Guard soldCount from dropping negative
            if (prod.soldCount < 0) {
              prod.soldCount = 0;
              await prod.save({ session });
            }
            const previousStock = prod.stock - item.quantity;
            await InventoryMovement.create(
              [
                {
                  productId: prod._id,
                  sku: prod.sku,
                  productName: prod.name,
                  movementType: newStatus === 'Cancelled' ? 'order_cancellation' : 'order_return',
                  previousStock: Math.max(0, previousStock),
                  quantity: item.quantity,
                  updatedStock: prod.stock,
                  reason: `Order ${newStatus.toLowerCase()} (${order.orderNumber})`,
                  orderId: order._id,
                  orderNumber: order.orderNumber,
                  performedBy: changedBy,
                },
              ],
              { session }
            );
          }
        }
        order.inventoryRestored = true;

        // Adjust customer spending stats accurately
        await Customer.updateOne(
          { _id: order.customerId },
          { $inc: { totalSpending: -Math.min(order.grandTotal, order.grandTotal) } },
          { session }
        );

        await createNotification(
          {
            type: newStatus === 'Cancelled' ? 'order_cancelled' : 'order_return',
            title: `Order ${newStatus}: ${order.orderNumber}`,
            message: `${order.orderNumber} was marked ${newStatus}. Inventory has been restored.`,
            severity: 'warning',
            link: `/admin/orders/${order._id}`,
            referenceId: order._id,
          },
          session
        );
      }

      await order.save({ session });
      updatedOrder = order;
    });
  } finally {
    await session.endSession();
  }

  return updatedOrder;
}
