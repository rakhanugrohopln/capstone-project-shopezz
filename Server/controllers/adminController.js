import path from 'path';
import fs from 'fs';
import {
  Product,
  Category,
  Orders,
  Customer,
  Promotion,
  Banner,
  InventoryMovement,
  Notification,
  ActivityLog,
  Review,
  Admin,
  User,
  ORDER_TRANSITIONS,
} from '../models/index.js';
import { AppError, asyncHandler, escapeRegex, isValidObjectId, slugify, formatRupiah } from '../utils/helpers.js';
import { logActivity, createNotification } from '../services/activityService.js';
import { updateOrderStatusTransactional } from '../services/orderService.js';
import { buildCsvReport } from '../services/exportService.js';
import { env } from '../config/env.js';

// ================== PRODUCTS ==================

export const adminListProducts = asyncHandler(async (req, res) => {
  const { q, category, status, stockState, sort = 'updated_desc', page = '1', limit = '15' } = req.query;
  const filter = {};
  if (status && ['active', 'draft', 'archived'].includes(status)) {
    filter.status = status;
  }
  if (category && category !== 'all') {
    if (isValidObjectId(category)) filter.categoryId = category;
    else filter.categoryName = new RegExp(`^${escapeRegex(category)}$`, 'i');
  }
  if (stockState === 'low') {
    filter.$expr = { $and: [{ $gt: ['$stock', 0] }, { $lte: ['$stock', '$lowStockThreshold'] }] };
  } else if (stockState === 'out') {
    filter.stock = 0;
  } else if (stockState === 'in') {
    filter.$expr = { $gt: ['$stock', '$lowStockThreshold'] };
  }
  if (q && String(q).trim()) {
    const rx = new RegExp(escapeRegex(String(q).trim()), 'i');
    filter.$or = [{ name: rx }, { sku: rx }, { brand: rx }, { categoryName: rx }];
  }

  const sortMap = {
    updated_desc: { updatedAt: -1 },
    created_desc: { createdAt: -1 },
    price_asc: { finalPrice: 1 },
    price_desc: { finalPrice: -1 },
    stock_asc: { stock: 1 },
    stock_desc: { stock: -1 },
    name_asc: { name: 1 },
  };
  const pageNum = Math.max(1, Number.parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 15));

  const [products, total] = await Promise.all([
    Product.find(filter)
      .sort(sortMap[sort] || sortMap.updated_desc)
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean(),
    Product.countDocuments(filter),
  ]);

  res.json({
    success: true,
    products,
    pagination: { page: pageNum, limit: limitNum, total, totalPages: Math.max(1, Math.ceil(total / limitNum)) },
  });
});

export const adminGetProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id).lean();
  if (!product) throw new AppError(404, 'Product not found.', 'NOT_FOUND');
  const movements = await InventoryMovement.find({ productId: product._id }).sort({ createdAt: -1 }).limit(20).lean();
  res.json({ success: true, product, movements });
});

export const adminExportProductsCsv = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status && ['active', 'draft', 'archived'].includes(req.query.status)) {
    filter.status = req.query.status;
  }
  const products = await Product.find(filter).sort({ categoryName: 1, name: 1 }).lean();
  const csv = buildCsvReport({
    title: 'Product Catalog Export',
    periodLabel: 'Current Snapshot',
    summaryRows: [
      ['Total Products', products.length],
      ['Active Products', products.filter((p) => p.status === 'active').length],
      ['Total Units in Stock', products.reduce((a, p) => a + p.stock, 0)],
    ],
    columns: [
      { key: 'sku', label: 'SKU' },
      { key: 'name', label: 'Product Name' },
      { key: 'brand', label: 'Brand' },
      { key: 'categoryName', label: 'Category' },
      { key: 'subcategory', label: 'Subcategory' },
      { key: 'originalPrice', label: 'Original Price (IDR)' },
      { key: 'discountPercentage', label: 'Discount (%)' },
      { key: 'finalPrice', label: 'Selling Price (IDR)' },
      { key: 'stock', label: 'Stock' },
      { key: 'lowStockThreshold', label: 'Low Stock Threshold' },
      { key: 'status', label: 'Status' },
    ],
    rows: products,
  });
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="shopez-products.csv"');
  res.send(csv);
});

export const adminCreateProduct = asyncHandler(async (req, res) => {
  const data = req.body;
  const category = await Category.findById(data.categoryId).lean();
  if (!category) throw new AppError(400, 'Selected category does not exist.', 'INVALID_CATEGORY');

  const sku = (data.sku && String(data.sku).trim())
    ? String(data.sku).trim().toUpperCase()
    : `SEZ-${slugify(category.name).slice(0, 3).toUpperCase()}-${Date.now().toString().slice(-6)}`;

  const existingSku = await Product.findOne({ sku }).lean();
  if (existingSku) throw new AppError(409, `A product with SKU "${sku}" already exists.`, 'DUPLICATE_SKU');

  const rawImages = Array.isArray(data.images) && data.images.length > 0
    ? data.images
    : data.mainImg
      ? [{ url: data.mainImg, alt: data.name, isPrimary: true }]
      : [];

  const images = rawImages.map((img, idx) =>
    typeof img === 'string'
      ? { url: img, alt: data.name, isPrimary: idx === 0 }
      : { url: img.url, alt: img.alt || data.name, isPrimary: Boolean(img.isPrimary) }
  );
  if (images.length > 0 && !images.some((i) => i.isPrimary)) {
    images[0].isPrimary = true;
  }
  const primaryImg = images.find((i) => i.isPrimary)?.url || '';

  const product = await Product.create({
    sku,
    name: String(data.name).trim(),
    slug: `${slugify(data.name)}-${sku.toLowerCase()}`,
    brand: String(data.brand || 'ShopEZ Select').trim(),
    categoryId: category._id,
    categoryName: category.name,
    subcategory: String(data.subcategory || '').trim(),
    shortDescription: String(data.shortDescription || data.description || '').slice(0, 260),
    description: String(data.description || data.shortDescription || '').trim(),
    specifications: Array.isArray(data.specifications)
      ? data.specifications.filter((s) => s && s.key && s.value)
      : [],
    images,
    mainImg: primaryImg,
    carousel: images.map((i) => i.url),
    costPrice: Number(data.costPrice || Math.round(Number(data.originalPrice || 0) * 0.6)),
    originalPrice: Number(data.originalPrice),
    discountPercentage: Number(data.discountPercentage || 0),
    stock: Math.max(0, Number.parseInt(data.stock ?? 0, 10)),
    lowStockThreshold: Math.max(0, Number.parseInt(data.lowStockThreshold ?? 5, 10)),
    sizes: Array.isArray(data.sizes) ? data.sizes.filter(Boolean) : [],
    colors: Array.isArray(data.colors) ? data.colors.filter(Boolean) : [],
    gender: ['Men', 'Women', 'Unisex', 'Kids'].includes(data.gender) ? data.gender : 'Unisex',
    weightGrams: Number(data.weightGrams || 250),
    isFeatured: Boolean(data.isFeatured),
    isDeal: Boolean(data.isDeal || Number(data.discountPercentage || 0) > 0),
    isRecommended: Boolean(data.isRecommended),
    tags: Array.isArray(data.tags) ? data.tags.map((t) => String(t).trim().toLowerCase()).filter(Boolean) : [],
    status: ['active', 'draft', 'archived'].includes(data.status) ? data.status : 'active',
  });

  if (product.stock > 0) {
    await InventoryMovement.create({
      productId: product._id,
      sku: product.sku,
      productName: product.name,
      movementType: 'initial',
      previousStock: 0,
      quantity: product.stock,
      updatedStock: product.stock,
      reason: 'Initial stock on product creation',
      performedBy: req.admin.username,
    });
  }

  await logActivity({
    actor: req.admin.username,
    actorId: req.admin._id,
    action: 'product_created',
    entityType: 'product',
    entityId: product._id,
    summary: `Created product "${product.name}" (${product.sku}) at ${formatRupiah(product.finalPrice)}.`,
    ipAddress: req.ip,
  });

  res.status(201).json({ success: true, message: 'Product created successfully.', product });
});

export const adminUpdateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new AppError(404, 'Product not found.', 'NOT_FOUND');

  const data = req.body;
  const previousStock = product.stock;

  if (data.categoryId) {
    const category = await Category.findById(data.categoryId).lean();
    if (!category) throw new AppError(400, 'Selected category does not exist.', 'INVALID_CATEGORY');
    product.categoryId = category._id;
    product.categoryName = category.name;
  }

  const scalarFields = [
    'name',
    'brand',
    'subcategory',
    'shortDescription',
    'description',
    'gender',
    'weightGrams',
    'lowStockThreshold',
    'isFeatured',
    'isDeal',
    'isRecommended',
    'status',
  ];
  for (const field of scalarFields) {
    if (data[field] !== undefined) product[field] = data[field];
  }
  if (data.sku !== undefined && String(data.sku).trim().toUpperCase() !== product.sku) {
    const nextSku = String(data.sku).trim().toUpperCase();
    const dup = await Product.findOne({ sku: nextSku, _id: { $ne: product._id } }).lean();
    if (dup) throw new AppError(409, `SKU "${nextSku}" is already in use.`, 'DUPLICATE_SKU');
    product.sku = nextSku;
  }
  if (data.originalPrice !== undefined) product.originalPrice = Number(data.originalPrice);
  if (data.costPrice !== undefined) product.costPrice = Number(data.costPrice);
  if (data.discountPercentage !== undefined) {
    product.discountPercentage = Number(data.discountPercentage);
    product.isDeal = Number(data.discountPercentage) > 0;
  }
  if (Array.isArray(data.sizes)) product.sizes = data.sizes.filter(Boolean);
  if (Array.isArray(data.colors)) product.colors = data.colors.filter(Boolean);
  if (Array.isArray(data.tags)) product.tags = data.tags.map((t) => String(t).trim().toLowerCase()).filter(Boolean);
  if (Array.isArray(data.specifications)) {
    product.specifications = data.specifications.filter((s) => s && s.key && s.value);
  }
  if (Array.isArray(data.images)) {
    const imgs = data.images.map((img, idx) =>
      typeof img === 'string'
        ? { url: img, alt: product.name, isPrimary: idx === 0 }
        : { url: img.url, alt: img.alt || product.name, isPrimary: Boolean(img.isPrimary) }
    );
    if (imgs.length > 0 && !imgs.some((i) => i.isPrimary)) imgs[0].isPrimary = true;
    product.images = imgs;
    product.mainImg = imgs.find((i) => i.isPrimary)?.url || '';
    product.carousel = imgs.map((i) => i.url);
  }
  if (data.stock !== undefined) {
    const nextStock = Number.parseInt(data.stock, 10);
    if (Number.isNaN(nextStock) || nextStock < 0) {
      throw new AppError(400, 'Stock cannot be negative.', 'INVALID_STOCK');
    }
    product.stock = nextStock;
  }

  await product.save();

  if (product.stock !== previousStock) {
    const delta = product.stock - previousStock;
    await InventoryMovement.create({
      productId: product._id,
      sku: product.sku,
      productName: product.name,
      movementType: 'adjustment',
      previousStock,
      quantity: delta,
      updatedStock: product.stock,
      reason: 'Updated via product editor',
      performedBy: req.admin.username,
    });
  }

  await logActivity({
    actor: req.admin.username,
    actorId: req.admin._id,
    action: 'product_updated',
    entityType: 'product',
    entityId: product._id,
    summary: `Updated product "${product.name}" (${product.sku}).`,
    ipAddress: req.ip,
  });

  res.json({ success: true, message: 'Product updated successfully.', product });
});

export const adminDuplicateProduct = asyncHandler(async (req, res) => {
  const src = await Product.findById(req.params.id).lean();
  if (!src) throw new AppError(404, 'Product not found.', 'NOT_FOUND');

  const newSku = `${src.sku}-COPY-${Date.now().toString().slice(-4)}`;
  const copy = await Product.create({
    ...src,
    _id: undefined,
    sku: newSku,
    name: `${src.name} (Copy)`,
    slug: `${slugify(src.name)}-copy-${Date.now().toString().slice(-4)}`,
    status: 'draft',
    soldCount: 0,
    viewCount: 0,
    rating: 0,
    reviewCount: 0,
    createdAt: undefined,
    updatedAt: undefined,
  });

  await logActivity({
    actor: req.admin.username,
    actorId: req.admin._id,
    action: 'product_duplicated',
    entityType: 'product',
    entityId: copy._id,
    summary: `Duplicated "${src.name}" into draft "${copy.name}".`,
    ipAddress: req.ip,
  });

  res.status(201).json({ success: true, message: 'Product duplicated as draft.', product: copy });
});

export const adminArchiveProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new AppError(404, 'Product not found.', 'NOT_FOUND');
  product.status = 'archived';
  await product.save();

  await logActivity({
    actor: req.admin.username,
    actorId: req.admin._id,
    action: 'product_archived',
    entityType: 'product',
    entityId: product._id,
    summary: `Archived product "${product.name}" (${product.sku}). Historical orders preserved.`,
    ipAddress: req.ip,
  });

  res.json({ success: true, message: 'Product archived successfully.', product });
});

export const adminRestoreProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new AppError(404, 'Product not found.', 'NOT_FOUND');
  product.status = 'active';
  await product.save();

  await logActivity({
    actor: req.admin.username,
    actorId: req.admin._id,
    action: 'product_restored',
    entityType: 'product',
    entityId: product._id,
    summary: `Restored product "${product.name}" (${product.sku}) to active catalog.`,
    ipAddress: req.ip,
  });

  res.json({ success: true, message: 'Product restored to active catalog.', product });
});

// ================== MEDIA UPLOAD ==================

export const adminUploadMedia = asyncHandler(async (req, res) => {
  const files = req.files || (req.file ? [req.file] : []);
  if (!files.length) {
    throw new AppError(400, 'Please select at least one valid image file.', 'NO_FILES');
  }
  const urls = files.map((f) => ({
    url: `/uploads/media/${path.basename(f.path)}`,
    filename: f.originalname,
    size: f.size,
    mimetype: f.mimetype,
  }));
  res.status(201).json({ success: true, files: urls });
});

// ================== INVENTORY ==================

export const adminGetInventory = asyncHandler(async (req, res) => {
  const { q, state = 'all', page = '1', limit = '20' } = req.query;
  const filter = { status: { $ne: 'archived' } };
  if (q && String(q).trim()) {
    const rx = new RegExp(escapeRegex(String(q).trim()), 'i');
    filter.$or = [{ name: rx }, { sku: rx }, { brand: rx }];
  }
  if (state === 'low') {
    filter.$expr = { $and: [{ $gt: ['$stock', 0] }, { $lte: ['$stock', '$lowStockThreshold'] }] };
  } else if (state === 'out') {
    filter.stock = 0;
  } else if (state === 'healthy') {
    filter.$expr = { $gt: ['$stock', '$lowStockThreshold'] };
  }

  const pageNum = Math.max(1, Number.parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 20));

  const [items, total, summaryAgg, recentMovements] = await Promise.all([
    Product.find(filter)
      .sort({ stock: 1, name: 1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .select('name sku brand categoryName stock lowStockThreshold costPrice finalPrice mainImg status updatedAt')
      .lean(),
    Product.countDocuments(filter),
    Product.aggregate([
      { $match: { status: { $ne: 'archived' } } },
      {
        $group: {
          _id: null,
          totalSkus: { $sum: 1 },
          totalUnits: { $sum: '$stock' },
          totalValue: { $sum: { $multiply: ['$stock', '$finalPrice'] } },
          lowStock: {
            $sum: {
              $cond: [
                { $and: [{ $gt: ['$stock', 0] }, { $lte: ['$stock', '$lowStockThreshold'] }] },
                1,
                0,
              ],
            },
          },
          outOfStock: { $sum: { $cond: [{ $eq: ['$stock', 0] }, 1, 0] } },
        },
      },
    ]),
    InventoryMovement.find().sort({ createdAt: -1 }).limit(30).lean(),
  ]);

  res.json({
    success: true,
    items,
    summary: summaryAgg[0] || { totalSkus: 0, totalUnits: 0, totalValue: 0, lowStock: 0, outOfStock: 0 },
    recentMovements,
    pagination: { page: pageNum, limit: limitNum, total, totalPages: Math.max(1, Math.ceil(total / limitNum)) },
  });
});

export const adminAdjustInventory = asyncHandler(async (req, res) => {
  const { movementType, quantity, reason, lowStockThreshold } = req.body;
  const qtyNum = Number.parseInt(quantity, 10);

  if (!['stock_in', 'stock_out', 'adjustment'].includes(movementType)) {
    throw new AppError(400, 'Invalid movement type.', 'INVALID_MOVEMENT');
  }
  if (Number.isNaN(qtyNum) || qtyNum < 0) {
    throw new AppError(400, 'Quantity must be a non-negative integer.', 'INVALID_QTY');
  }

  const product = await Product.findById(req.params.id);
  if (!product) throw new AppError(404, 'Product not found.', 'NOT_FOUND');

  const previousStock = product.stock;
  let updatedStock = previousStock;
  let delta = 0;

  if (movementType === 'stock_in') {
    updatedStock = previousStock + qtyNum;
    delta = qtyNum;
  } else if (movementType === 'stock_out') {
    if (previousStock - qtyNum < 0) {
      throw new AppError(400, `Cannot remove ${qtyNum} unit(s). Only ${previousStock} in stock.`, 'NEGATIVE_STOCK');
    }
    updatedStock = previousStock - qtyNum;
    delta = -qtyNum;
  } else {
    updatedStock = qtyNum;
    delta = qtyNum - previousStock;
  }

  product.stock = updatedStock;
  if (lowStockThreshold !== undefined && !Number.isNaN(Number(lowStockThreshold))) {
    product.lowStockThreshold = Math.max(0, Number.parseInt(lowStockThreshold, 10));
  }
  await product.save();

  const movement = await InventoryMovement.create({
    productId: product._id,
    sku: product.sku,
    productName: product.name,
    movementType,
    previousStock,
    quantity: delta,
    updatedStock,
    reason: String(reason || `Manual ${movementType.replace('_', ' ')}`).slice(0, 240),
    performedBy: req.admin.username,
  });

  if (updatedStock === 0) {
    await createNotification({
      type: 'out_of_stock',
      title: `Out of Stock: ${product.name}`,
      message: `${product.name} (${product.sku}) stock is now 0.`,
      severity: 'critical',
      link: '/admin/inventory',
      referenceId: product._id,
    });
  } else if (updatedStock <= product.lowStockThreshold) {
    await createNotification({
      type: 'low_stock',
      title: `Low Stock Alert: ${product.name}`,
      message: `${product.name} (${product.sku}) has ${updatedStock} unit(s) left.`,
      severity: 'warning',
      link: '/admin/inventory',
      referenceId: product._id,
    });
  }

  await logActivity({
    actor: req.admin.username,
    actorId: req.admin._id,
    action: 'inventory_adjusted',
    entityType: 'inventory',
    entityId: product._id,
    summary: `Adjusted stock for "${product.name}" (${previousStock} → ${updatedStock}).`,
    metadata: { movementType, delta, reason: movement.reason },
    ipAddress: req.ip,
  });

  res.json({ success: true, message: 'Inventory updated successfully.', product, movement });
});

// ================== ORDERS ==================

export const adminListOrders = asyncHandler(async (req, res) => {
  const { q, status, paymentStatus, startDate, endDate, page = '1', limit = '15' } = req.query;
  const filter = {};
  if (status && status !== 'all') {
    if (status === 'processing_group') {
      filter.orderStatus = { $in: ['Confirmed', 'Processing', 'Packed'] };
    } else if (status === 'shipped_group') {
      filter.orderStatus = { $in: ['Shipped', 'Out for Delivery'] };
    } else {
      filter.orderStatus = status;
    }
  }
  if (paymentStatus && paymentStatus !== 'all') {
    filter.paymentStatus = paymentStatus;
  }
  if (startDate || endDate) {
    filter.createdAt = {};
    if (startDate) filter.createdAt.$gte = new Date(`${startDate}T00:00:00+07:00`);
    if (endDate) filter.createdAt.$lte = new Date(`${endDate}T23:59:59.999+07:00`);
  }
  if (q && String(q).trim()) {
    const rx = new RegExp(escapeRegex(String(q).trim()), 'i');
    filter.$or = [
      { orderNumber: rx },
      { 'customerSnapshot.name': rx },
      { 'customerSnapshot.email': rx },
      { trackingNumber: rx },
    ];
  }

  const pageNum = Math.max(1, Number.parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 15));

  const [orders, total] = await Promise.all([
    Orders.find(filter)
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean(),
    Orders.countDocuments(filter),
  ]);

  res.json({
    success: true,
    orders,
    pagination: { page: pageNum, limit: limitNum, total, totalPages: Math.max(1, Math.ceil(total / limitNum)) },
  });
});

export const adminGetOrder = asyncHandler(async (req, res) => {
  const order = await Orders.findById(req.params.id).lean();
  if (!order) throw new AppError(404, 'Order not found.', 'ORDER_NOT_FOUND');
  res.json({
    success: true,
    order,
    allowedNextStatuses: ORDER_TRANSITIONS[order.orderStatus] || [],
  });
});

export const adminUpdateOrderStatus = asyncHandler(async (req, res) => {
  const { status, note, trackingNumber, courierName, cancellationReason, adminNotes } = req.body;
  if (!status) throw new AppError(400, 'Target order status is required.', 'VALIDATION_ERROR');

  const updated = await updateOrderStatusTransactional({
    orderId: req.params.id,
    newStatus: status,
    note,
    trackingNumber,
    courierName,
    cancellationReason,
    changedBy: req.admin.username,
  });

  if (adminNotes !== undefined) {
    updated.adminNotes = String(adminNotes).slice(0, 1000);
    await updated.save();
  }

  await logActivity({
    actor: req.admin.username,
    actorId: req.admin._id,
    action: 'order_status_updated',
    entityType: 'order',
    entityId: updated._id,
    summary: `Updated order ${updated.orderNumber} status to "${updated.orderStatus}".`,
    metadata: { status: updated.orderStatus, trackingNumber: updated.trackingNumber },
    ipAddress: req.ip,
  });

  res.json({
    success: true,
    message: `Order status updated to ${updated.orderStatus}.`,
    order: updated,
    allowedNextStatuses: ORDER_TRANSITIONS[updated.orderStatus] || [],
  });
});

export const adminUpdateOrderPayment = asyncHandler(async (req, res) => {
  const { paymentStatus, note } = req.body;
  if (!['pending', 'paid', 'failed', 'refunded'].includes(paymentStatus)) {
    throw new AppError(400, 'Invalid payment status.', 'INVALID_PAYMENT_STATUS');
  }
  const order = await Orders.findById(req.params.id);
  if (!order) throw new AppError(404, 'Order not found.', 'ORDER_NOT_FOUND');

  order.paymentStatus = paymentStatus;
  if (paymentStatus === 'paid' && !order.paidAt) order.paidAt = new Date();
  if (paymentStatus === 'refunded') order.refundAmount = order.grandTotal;
  if (note) {
    order.statusHistory.push({
      status: order.orderStatus,
      note: `Payment marked ${paymentStatus}: ${note}`,
      changedBy: req.admin.username,
      timestamp: new Date(),
    });
  }
  await order.save();

  await logActivity({
    actor: req.admin.username,
    actorId: req.admin._id,
    action: 'order_payment_updated',
    entityType: 'order',
    entityId: order._id,
    summary: `Updated payment status for ${order.orderNumber} to "${paymentStatus}".`,
    ipAddress: req.ip,
  });

  res.json({ success: true, message: `Payment status updated to ${paymentStatus}.`, order });
});

export const adminExportOrdersCsv = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status && req.query.status !== 'all') filter.orderStatus = req.query.status;
  const orders = await Orders.find(filter).sort({ createdAt: -1 }).lean();
  const csv = buildCsvReport({
    title: 'Orders Export',
    periodLabel: req.query.status ? `Status: ${req.query.status}` : 'All Orders',
    summaryRows: [
      ['Total Orders', orders.length],
      ['Paid Orders', orders.filter((o) => o.paymentStatus === 'paid').length],
      ['Gross Order Value (IDR)', orders.reduce((a, o) => a + o.grandTotal, 0)],
    ],
    columns: [
      { key: 'orderNumber', label: 'Order Number' },
      { key: 'date', label: 'Order Date' },
      { key: 'customerName', label: 'Customer Name' },
      { key: 'customerEmail', label: 'Email' },
      { key: 'itemsCount', label: 'Items' },
      { key: 'paymentMethod', label: 'Payment Method' },
      { key: 'paymentStatus', label: 'Payment Status' },
      { key: 'orderStatus', label: 'Order Status' },
      { key: 'grandTotal', label: 'Grand Total (IDR)' },
    ],
    rows: orders.map((o) => ({
      orderNumber: o.orderNumber,
      date: new Date(o.createdAt).toLocaleString('en-US', { timeZone: 'Asia/Jakarta' }),
      customerName: o.customerSnapshot?.name || '',
      customerEmail: o.customerSnapshot?.email || '',
      itemsCount: o.items?.reduce((a, i) => a + i.quantity, 0) || 0,
      paymentMethod: o.paymentMethod,
      paymentStatus: o.paymentStatus,
      orderStatus: o.orderStatus,
      grandTotal: o.grandTotal,
    })),
  });
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="shopez-orders.csv"');
  res.send(csv);
});

// ================== CATEGORIES ==================

export const adminListCategories = asyncHandler(async (_req, res) => {
  const [categories, counts] = await Promise.all([
    Category.find().sort({ displayOrder: 1, name: 1 }).lean(),
    Product.aggregate([{ $group: { _id: '$categoryId', count: { $sum: 1 } } }]),
  ]);
  const map = new Map(counts.map((c) => [String(c._id), c.count]));
  res.json({
    success: true,
    categories: categories.map((c) => ({ ...c, productCount: map.get(String(c._id)) || 0 })),
  });
});

export const adminCreateCategory = asyncHandler(async (req, res) => {
  const { name, description, image, subcategories, displayOrder, status } = req.body;
  if (!name || !String(name).trim()) throw new AppError(400, 'Category name is required.', 'VALIDATION_ERROR');
  const slug = slugify(name);
  const subs = Array.isArray(subcategories)
    ? subcategories
        .map((s) => (typeof s === 'string' ? s.trim() : s?.name?.trim()))
        .filter(Boolean)
        .map((subName) => ({ name: subName, slug: slugify(subName) }))
    : [];

  const cat = await Category.create({
    name: String(name).trim(),
    slug,
    description: String(description || ''),
    image: String(image || ''),
    subcategories: subs,
    displayOrder: Number(displayOrder || 0),
    status: status === 'archived' ? 'archived' : 'active',
  });

  await logActivity({
    actor: req.admin.username,
    actorId: req.admin._id,
    action: 'category_created',
    entityType: 'category',
    entityId: cat._id,
    summary: `Created category "${cat.name}".`,
    ipAddress: req.ip,
  });

  res.status(201).json({ success: true, message: 'Category created.', category: cat });
});

export const adminUpdateCategory = asyncHandler(async (req, res) => {
  const cat = await Category.findById(req.params.id);
  if (!cat) throw new AppError(404, 'Category not found.', 'NOT_FOUND');

  const { name, description, image, subcategories, displayOrder, status } = req.body;
  if (name !== undefined && String(name).trim()) {
    cat.name = String(name).trim();
    cat.slug = slugify(name);
    await Product.updateMany({ categoryId: cat._id }, { $set: { categoryName: cat.name } });
  }
  if (description !== undefined) cat.description = String(description);
  if (image !== undefined) cat.image = String(image);
  if (displayOrder !== undefined) cat.displayOrder = Number(displayOrder);
  if (status && ['active', 'archived'].includes(status)) cat.status = status;
  if (Array.isArray(subcategories)) {
    cat.subcategories = subcategories
      .map((s) => (typeof s === 'string' ? s.trim() : s?.name?.trim()))
      .filter(Boolean)
      .map((subName) => ({ name: subName, slug: slugify(subName) }));
  }
  await cat.save();

  await logActivity({
    actor: req.admin.username,
    actorId: req.admin._id,
    action: 'category_updated',
    entityType: 'category',
    entityId: cat._id,
    summary: `Updated category "${cat.name}".`,
    ipAddress: req.ip,
  });

  res.json({ success: true, message: 'Category updated.', category: cat });
});

export const adminDeleteCategory = asyncHandler(async (req, res) => {
  const count = await Product.countDocuments({ categoryId: req.params.id });
  if (count > 0) {
    throw new AppError(
      400,
      `Cannot delete category with ${count} linked product(s). Archive it or reassign products first.`,
      'CATEGORY_IN_USE'
    );
  }
  const deleted = await Category.findByIdAndDelete(req.params.id);
  if (!deleted) throw new AppError(404, 'Category not found.', 'NOT_FOUND');
  res.json({ success: true, message: 'Category deleted.' });
});

// ================== BANNERS ==================

export const adminListBanners = asyncHandler(async (_req, res) => {
  const banners = await Banner.find().sort({ displayOrder: 1, createdAt: -1 }).lean();
  res.json({ success: true, banners });
});

export const adminCreateBanner = asyncHandler(async (req, res) => {
  const banner = await Banner.create({
    title: req.body.title,
    subtitle: req.body.subtitle || '',
    description: req.body.description || '',
    badgeText: req.body.badgeText || '',
    buttonText: req.body.buttonText || 'Shop Now',
    destinationLink: req.body.destinationLink || '/products',
    image: req.body.image,
    textPosition: req.body.textPosition === 'left' ? 'left' : 'right',
    displayOrder: Number(req.body.displayOrder || 0),
    startDate: req.body.startDate || null,
    endDate: req.body.endDate || null,
    isActive: req.body.isActive !== false,
  });

  await logActivity({
    actor: req.admin.username,
    actorId: req.admin._id,
    action: 'banner_created',
    entityType: 'banner',
    entityId: banner._id,
    summary: `Created homepage banner "${banner.title}".`,
    ipAddress: req.ip,
  });

  res.status(201).json({ success: true, message: 'Banner created.', banner });
});

export const adminUpdateBanner = asyncHandler(async (req, res) => {
  const banner = await Banner.findByIdAndUpdate(
    req.params.id,
    {
      $set: {
        ...(req.body.title !== undefined && { title: req.body.title }),
        ...(req.body.subtitle !== undefined && { subtitle: req.body.subtitle }),
        ...(req.body.description !== undefined && { description: req.body.description }),
        ...(req.body.badgeText !== undefined && { badgeText: req.body.badgeText }),
        ...(req.body.buttonText !== undefined && { buttonText: req.body.buttonText }),
        ...(req.body.destinationLink !== undefined && { destinationLink: req.body.destinationLink }),
        ...(req.body.image !== undefined && { image: req.body.image }),
        ...(req.body.textPosition !== undefined && { textPosition: req.body.textPosition }),
        ...(req.body.displayOrder !== undefined && { displayOrder: Number(req.body.displayOrder) }),
        ...(req.body.startDate !== undefined && { startDate: req.body.startDate || null }),
        ...(req.body.endDate !== undefined && { endDate: req.body.endDate || null }),
        ...(req.body.isActive !== undefined && { isActive: Boolean(req.body.isActive) }),
      },
    },
    { new: true, runValidators: true }
  );
  if (!banner) throw new AppError(404, 'Banner not found.', 'NOT_FOUND');

  await logActivity({
    actor: req.admin.username,
    actorId: req.admin._id,
    action: 'banner_updated',
    entityType: 'banner',
    entityId: banner._id,
    summary: `Updated homepage banner "${banner.title}".`,
    ipAddress: req.ip,
  });

  res.json({ success: true, message: 'Banner updated.', banner });
});

export const adminDeleteBanner = asyncHandler(async (req, res) => {
  const banner = await Banner.findByIdAndDelete(req.params.id);
  if (!banner) throw new AppError(404, 'Banner not found.', 'NOT_FOUND');
  await logActivity({
    actor: req.admin.username,
    actorId: req.admin._id,
    action: 'banner_deleted',
    entityType: 'banner',
    entityId: banner._id,
    summary: `Deleted homepage banner "${banner.title}".`,
    ipAddress: req.ip,
  });
  res.json({ success: true, message: 'Banner deleted.' });
});

// ================== PROMOTIONS / DISCOUNTS ==================

export const adminListPromotions = asyncHandler(async (_req, res) => {
  const promotions = await Promotion.find().sort({ createdAt: -1 }).lean();
  res.json({ success: true, promotions });
});

export const adminCreatePromotion = asyncHandler(async (req, res) => {
  const payload = {
    name: req.body.name,
    code: req.body.code ? String(req.body.code).trim().toUpperCase() : undefined,
    description: req.body.description || '',
    type: req.body.type || 'coupon',
    discountType: req.body.discountType || 'percentage',
    discountValue: Number(req.body.discountValue),
    targetProductIds: req.body.targetProductIds || [],
    targetCategoryIds: req.body.targetCategoryIds || [],
    minPurchase: Number(req.body.minPurchase || 0),
    maxDiscount: req.body.maxDiscount ? Number(req.body.maxDiscount) : null,
    usageLimit: req.body.usageLimit ? Number(req.body.usageLimit) : null,
    startDate: new Date(req.body.startDate),
    endDate: new Date(req.body.endDate),
    status: req.body.status === 'inactive' ? 'inactive' : 'active',
  };
  if (payload.endDate <= payload.startDate) {
    throw new AppError(400, 'End date must be after start date.', 'INVALID_DATE_RANGE');
  }
  const promo = await Promotion.create(payload);

  // If product/category discount is applied, also inform admin — products keep their own discountPercentage
  await logActivity({
    actor: req.admin.username,
    actorId: req.admin._id,
    action: 'promotion_created',
    entityType: 'promotion',
    entityId: promo._id,
    summary: `Created promotion "${promo.name}"${promo.code ? ` (${promo.code})` : ''}.`,
    ipAddress: req.ip,
  });

  res.status(201).json({ success: true, message: 'Promotion created.', promotion: promo });
});

export const adminUpdatePromotion = asyncHandler(async (req, res) => {
  const promo = await Promotion.findById(req.params.id);
  if (!promo) throw new AppError(404, 'Promotion not found.', 'NOT_FOUND');

  for (const field of ['name', 'description', 'type', 'discountType', 'status']) {
    if (req.body[field] !== undefined) promo[field] = req.body[field];
  }
  if (req.body.code !== undefined) {
    promo.code = req.body.code ? String(req.body.code).trim().toUpperCase() : undefined;
  }
  if (req.body.discountValue !== undefined) promo.discountValue = Number(req.body.discountValue);
  if (req.body.minPurchase !== undefined) promo.minPurchase = Number(req.body.minPurchase);
  if (req.body.maxDiscount !== undefined) promo.maxDiscount = req.body.maxDiscount ? Number(req.body.maxDiscount) : null;
  if (req.body.usageLimit !== undefined) promo.usageLimit = req.body.usageLimit ? Number(req.body.usageLimit) : null;
  if (req.body.startDate) promo.startDate = new Date(req.body.startDate);
  if (req.body.endDate) promo.endDate = new Date(req.body.endDate);
  if (Array.isArray(req.body.targetProductIds)) promo.targetProductIds = req.body.targetProductIds;
  if (Array.isArray(req.body.targetCategoryIds)) promo.targetCategoryIds = req.body.targetCategoryIds;

  await promo.save();

  await logActivity({
    actor: req.admin.username,
    actorId: req.admin._id,
    action: 'promotion_updated',
    entityType: 'promotion',
    entityId: promo._id,
    summary: `Updated promotion "${promo.name}".`,
    ipAddress: req.ip,
  });

  res.json({ success: true, message: 'Promotion updated.', promotion: promo });
});

export const adminDeletePromotion = asyncHandler(async (req, res) => {
  const promo = await Promotion.findByIdAndDelete(req.params.id);
  if (!promo) throw new AppError(404, 'Promotion not found.', 'NOT_FOUND');
  res.json({ success: true, message: 'Promotion deleted.' });
});

// ================== CUSTOMERS & REVIEWS ==================

export const adminListCustomers = asyncHandler(async (req, res) => {
  const { q, status, page = '1', limit = '15' } = req.query;
  const filter = {};
  if (status && ['active', 'inactive'].includes(status)) filter.status = status;
  if (q && String(q).trim()) {
    const rx = new RegExp(escapeRegex(String(q).trim()), 'i');
    filter.$or = [{ name: rx }, { email: rx }, { phone: rx }, { city: rx }];
  }
  const pageNum = Math.max(1, Number.parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 15));

  const [customers, total] = await Promise.all([
    Customer.find(filter)
      .sort({ lastPurchaseAt: -1, createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean(),
    Customer.countDocuments(filter),
  ]);

  res.json({
    success: true,
    customers,
    pagination: { page: pageNum, limit: limitNum, total, totalPages: Math.max(1, Math.ceil(total / limitNum)) },
  });
});

export const adminGetCustomer = asyncHandler(async (req, res) => {
  const customer = await Customer.findById(req.params.id).lean();
  if (!customer) throw new AppError(404, 'Customer not found.', 'NOT_FOUND');
  const orders = await Orders.find({ customerId: customer._id }).sort({ createdAt: -1 }).lean();
  res.json({ success: true, customer, orders });
});

export const adminListReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find()
    .populate('productId', 'name sku mainImg')
    .sort({ createdAt: -1 })
    .lean();
  res.json({ success: true, reviews });
});

export const adminToggleReviewStatus = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) throw new AppError(404, 'Review not found.', 'NOT_FOUND');
  review.status = review.status === 'published' ? 'hidden' : 'published';
  await review.save();

  const stats = await Review.aggregate([
    { $match: { productId: review.productId, status: 'published' } },
    { $group: { _id: '$productId', avgRating: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  await Product.updateOne(
    { _id: review.productId },
    {
      $set: {
        rating: stats[0] ? Math.round(stats[0].avgRating * 10) / 10 : 0,
        reviewCount: stats[0] ? stats[0].count : 0,
      },
    }
  );

  res.json({ success: true, message: `Review is now ${review.status}.`, review });
});

// ================== NOTIFICATIONS, ACTIVITY, SETTINGS ==================

export const adminListNotifications = asyncHandler(async (_req, res) => {
  const [notifications, unreadCount] = await Promise.all([
    Notification.find().sort({ createdAt: -1 }).limit(50).lean(),
    Notification.countDocuments({ isRead: false }),
  ]);
  res.json({ success: true, notifications, unreadCount });
});

export const adminMarkNotificationRead = asyncHandler(async (req, res) => {
  await Notification.updateOne({ _id: req.params.id }, { $set: { isRead: true, readAt: new Date() } });
  const unreadCount = await Notification.countDocuments({ isRead: false });
  res.json({ success: true, unreadCount });
});

export const adminMarkAllNotificationsRead = asyncHandler(async (_req, res) => {
  await Notification.updateMany({ isRead: false }, { $set: { isRead: true, readAt: new Date() } });
  res.json({ success: true, unreadCount: 0 });
});

export const adminListActivityLogs = asyncHandler(async (req, res) => {
  const { entityType, page = '1', limit = '30' } = req.query;
  const filter = {};
  if (entityType && entityType !== 'all') filter.entityType = entityType;
  const pageNum = Math.max(1, Number.parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 30));

  const [logs, total] = await Promise.all([
    ActivityLog.find(filter)
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean(),
    ActivityLog.countDocuments(filter),
  ]);
  res.json({
    success: true,
    logs,
    pagination: { page: pageNum, limit: limitNum, total, totalPages: Math.max(1, Math.ceil(total / limitNum)) },
  });
});

export const adminGetSettings = asyncHandler(async (_req, res) => {
  const settings = await Admin.findOne({ key: 'default' }).lean();
  res.json({ success: true, settings });
});

export const adminUpdateSettings = asyncHandler(async (req, res) => {
  const allowed = [
    'storeName',
    'storeTagline',
    'storeEmail',
    'storePhone',
    'storeAddress',
    'inventorySettings',
    'deliverySettings',
    'storeSettings',
  ];
  const update = {};
  for (const k of allowed) {
    if (req.body[k] !== undefined) update[k] = req.body[k];
  }
  const settings = await Admin.findOneAndUpdate(
    { key: 'default' },
    { $set: update },
    { new: true, upsert: true }
  );

  await logActivity({
    actor: req.admin.username,
    actorId: req.admin._id,
    action: 'settings_updated',
    entityType: 'settings',
    entityId: settings._id,
    summary: 'Updated store settings and delivery/inventory configuration.',
    ipAddress: req.ip,
  });

  res.json({ success: true, message: 'Store settings saved.', settings });
});

export const adminUpdateProfile = asyncHandler(async (req, res) => {
  const { fullName, email } = req.body;
  const user = await User.findById(req.admin._id);
  if (!user) throw new AppError(404, 'Administrator not found.', 'NOT_FOUND');
  if (fullName !== undefined) user.fullName = String(fullName).trim();
  if (email !== undefined) user.email = String(email).trim() ? String(email).trim().toLowerCase() : undefined;
  await user.save();
  res.json({
    success: true,
    message: 'Profile updated.',
    user: { id: user._id, username: user.username, fullName: user.fullName, email: user.email || null, role: user.role },
  });
});
