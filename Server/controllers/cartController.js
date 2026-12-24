import { Cart, Product } from '../models/index.js';
import { AppError, asyncHandler } from '../utils/helpers.js';
import { calculateShippingCost, getDeliverySettings } from '../services/pricingService.js';

async function buildCartResponse(guestSessionRef) {
  const [cart, deliverySettings] = await Promise.all([
    guestSessionRef ? Cart.findOne({ guestSessionReference: guestSessionRef }).lean() : Promise.resolve(null),
    getDeliverySettings(),
  ]);

  if (!cart || !cart.items || cart.items.length === 0) {
    return {
      items: [],
      savedForLater: [],
      summary: {
        itemCount: 0,
        totalProductValue: 0,
        totalDiscount: 0,
        netSubtotal: 0,
        standardDeliveryCost: 0,
        expressDeliveryCost: 0,
        freeShippingThreshold: deliverySettings.freeShippingThreshold,
        grandTotal: 0,
        totalSavings: 0,
      },
    };
  }

  const productIds = cart.items.map((it) => it.productId);
  const products = await Product.find({ _id: { $in: productIds } }).lean();
  const prodMap = new Map(products.map((p) => [String(p._id), p]));

  const activeItems = [];
  const savedItems = [];

  let totalProductValue = 0;
  let totalDiscount = 0;
  let itemCount = 0;

  for (const item of cart.items) {
    const prod = prodMap.get(String(item.productId));
    if (!prod || prod.status !== 'active') continue;

    const unitOriginal = Math.round(prod.originalPrice);
    const unitFinal = Math.round(prod.finalPrice);
    const unitDiscount = Math.max(0, unitOriginal - unitFinal);
    const lineSubtotal = unitFinal * item.quantity;

    const enriched = {
      _id: item._id,
      productId: prod._id,
      slug: prod.slug,
      name: prod.name,
      brand: prod.brand,
      sku: prod.sku,
      categoryName: prod.categoryName,
      image: prod.mainImg || prod.images?.[0]?.url || '',
      originalPrice: unitOriginal,
      discountPercentage: prod.discountPercentage || 0,
      unitPrice: unitFinal,
      stock: prod.stock,
      selectedSize: item.selectedSize || '',
      selectedColor: item.selectedColor || '',
      quantity: item.quantity,
      lineOriginal: unitOriginal * item.quantity,
      lineDiscount: unitDiscount * item.quantity,
      lineTotal: lineSubtotal,
      savedForLater: Boolean(item.savedForLater),
      exceedsStock: item.quantity > prod.stock,
    };

    if (item.savedForLater) {
      savedItems.push(enriched);
    } else {
      activeItems.push(enriched);
      itemCount += item.quantity;
      totalProductValue += unitOriginal * item.quantity;
      totalDiscount += unitDiscount * item.quantity;
    }
  }

  const netSubtotal = Math.max(0, totalProductValue - totalDiscount);
  const standardDeliveryCost = calculateShippingCost('standard', netSubtotal, deliverySettings);
  const expressDeliveryCost = calculateShippingCost('express', netSubtotal, deliverySettings);
  const grandTotal = netSubtotal + standardDeliveryCost;

  return {
    items: activeItems,
    savedForLater: savedItems,
    summary: {
      itemCount,
      totalProductValue,
      totalDiscount,
      netSubtotal,
      standardDeliveryCost,
      expressDeliveryCost,
      freeShippingThreshold: deliverySettings.freeShippingThreshold,
      grandTotal,
      totalSavings: totalDiscount,
    },
  };
}

export const getCart = asyncHandler(async (req, res) => {
  const data = await buildCartResponse(req.guestSessionRef);
  res.json({ success: true, ...data });
});

export const addToCart = asyncHandler(async (req, res) => {
  const guestSessionRef = req.ensureGuestSession ? req.ensureGuestSession() : req.guestSessionRef;
  const { productId, quantity, selectedSize, selectedColor } = req.validatedBody;

  const product = await Product.findOne({ _id: productId, status: 'active' }).lean();
  if (!product) {
    throw new AppError(404, 'Product not found or unavailable.', 'PRODUCT_NOT_FOUND');
  }
  if (product.stock < 1) {
    throw new AppError(400, 'This product is currently out of stock.', 'OUT_OF_STOCK');
  }

  let cart = await Cart.findOne({ guestSessionReference: guestSessionRef });
  if (!cart) {
    if (quantity > product.stock) {
      throw new AppError(400, `Only ${product.stock} unit(s) available in stock.`, 'INSUFFICIENT_STOCK');
    }
    cart = await Cart.create({
      guestSessionReference: guestSessionRef,
      items: [{ productId, quantity, selectedSize, selectedColor, savedForLater: false }],
    });
  } else {
    const existing = cart.items.find(
      (it) =>
        String(it.productId) === String(productId) &&
        (it.selectedSize || '') === (selectedSize || '') &&
        (it.selectedColor || '') === (selectedColor || '') &&
        !it.savedForLater
    );
    if (existing) {
      const nextQty = existing.quantity + quantity;
      if (nextQty > product.stock) {
        throw new AppError(
          400,
          `Cannot add ${quantity} more. Only ${product.stock} unit(s) available in stock.`,
          'INSUFFICIENT_STOCK'
        );
      }
      existing.quantity = nextQty;
    } else {
      if (quantity > product.stock) {
        throw new AppError(400, `Only ${product.stock} unit(s) available in stock.`, 'INSUFFICIENT_STOCK');
      }
      cart.items.push({ productId, quantity, selectedSize, selectedColor, savedForLater: false });
    }
    await cart.save();
  }

  const data = await buildCartResponse(guestSessionRef);
  res.status(201).json({ success: true, message: `"${product.name}" added to your cart.`, ...data });
});

export const updateCartItem = asyncHandler(async (req, res) => {
  const guestSessionRef = req.guestSessionRef;
  if (!guestSessionRef) {
    throw new AppError(404, 'Shopping cart not found.', 'CART_NOT_FOUND');
  }
  const cart = await Cart.findOne({ guestSessionReference: guestSessionRef });
  if (!cart) {
    throw new AppError(404, 'Shopping cart not found.', 'CART_NOT_FOUND');
  }

  const item = cart.items.id(req.params.id);
  if (!item) {
    throw new AppError(404, 'Cart item not found.', 'CART_ITEM_NOT_FOUND');
  }

  const product = await Product.findById(item.productId).lean();
  if (!product || product.status !== 'active') {
    throw new AppError(400, 'This product is no longer available.', 'PRODUCT_UNAVAILABLE');
  }

  const { quantity, selectedSize, selectedColor, savedForLater } = req.validatedBody;
  if (quantity !== undefined) {
    if (quantity > product.stock) {
      throw new AppError(400, `Only ${product.stock} unit(s) available in stock.`, 'INSUFFICIENT_STOCK');
    }
    item.quantity = quantity;
  }
  if (selectedSize !== undefined) item.selectedSize = selectedSize;
  if (selectedColor !== undefined) item.selectedColor = selectedColor;
  if (savedForLater !== undefined) {
    if (!savedForLater && item.quantity > product.stock) {
      throw new AppError(400, `Only ${product.stock} unit(s) available in stock.`, 'INSUFFICIENT_STOCK');
    }
    item.savedForLater = savedForLater;
  }

  await cart.save();
  const data = await buildCartResponse(guestSessionRef);
  res.json({ success: true, message: 'Cart updated.', ...data });
});

export const removeCartItem = asyncHandler(async (req, res) => {
  const guestSessionRef = req.guestSessionRef;
  if (!guestSessionRef) {
    throw new AppError(404, 'Shopping cart not found.', 'CART_NOT_FOUND');
  }
  const cart = await Cart.findOne({ guestSessionReference: guestSessionRef });
  if (!cart) {
    throw new AppError(404, 'Shopping cart not found.', 'CART_NOT_FOUND');
  }

  const item = cart.items.id(req.params.id);
  if (!item) {
    throw new AppError(404, 'Cart item not found.', 'CART_ITEM_NOT_FOUND');
  }

  item.deleteOne();
  await cart.save();

  const data = await buildCartResponse(guestSessionRef);
  res.json({ success: true, message: 'Item removed from cart.', ...data });
});
