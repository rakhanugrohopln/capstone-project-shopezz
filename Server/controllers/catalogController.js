import {
  Product,
  Category,
  Banner,
  Review,
  RecentlyViewed,
  Orders,
  Admin,
} from '../models/index.js';
import { AppError, asyncHandler, escapeRegex, isValidObjectId } from '../utils/helpers.js';

export const getStoreConfig = asyncHandler(async (_req, res) => {
  const cfg = await Admin.findOne({ key: 'default' }).lean();
  res.json({
    success: true,
    store: {
      storeName: cfg?.storeName || 'ShopEZ',
      officialTitle: cfg?.officialTitle || 'ShopEZ: One-Stop Shop for Online Purchases',
      storeTagline: cfg?.storeTagline || 'Discover More. Spend Less.',
      storeEmail: cfg?.storeEmail || 'support@shopez.local',
      storePhone: cfg?.storePhone || '+62 21 5550 1234',
      storeAddress: cfg?.storeAddress || 'Jl. Jenderal Sudirman No. 45, Jakarta, Indonesia',
      currency: cfg?.currency || 'IDR',
      timezone: cfg?.timezone || 'Asia/Jakarta',
      deliverySettings: cfg?.deliverySettings || {
        standardCost: 15000,
        expressCost: 35000,
        freeShippingThreshold: 500000,
        standardEtaDays: '3-5 business days',
        expressEtaDays: '1-2 business days',
      },
      simulatedPaymentNotice:
        cfg?.storeSettings?.simulatedPaymentNotice ||
        'Simulated payment methods are processed locally only. No real money is charged.',
      allowGuestCancellationBeforeShip:
        cfg?.storeSettings?.allowGuestCancellationBeforeShip ?? true,
    },
  });
});

export const getHomepageData = asyncHandler(async (req, res) => {
  const now = new Date();
  const [banners, categories, featured, deals, bestSellers, newArrivals, recommended, recentDoc] =
    await Promise.all([
      Banner.find({
        isActive: true,
        $and: [
          { $or: [{ startDate: null }, { startDate: { $lte: now } }] },
          { $or: [{ endDate: null }, { endDate: { $gte: now } }] },
        ],
      })
        .sort({ displayOrder: 1, createdAt: -1 })
        .lean(),
      Category.find({ status: 'active' }).sort({ displayOrder: 1, name: 1 }).lean(),
      Product.find({ status: 'active', isFeatured: true }).sort({ createdAt: -1 }).limit(8).lean(),
      Product.find({ status: 'active', discountPercentage: { $gt: 0 } })
        .sort({ discountPercentage: -1, createdAt: -1 })
        .limit(8)
        .lean(),
      Product.find({ status: 'active' }).sort({ soldCount: -1, rating: -1, isFeatured: -1, sku: 1 }).limit(8).lean(),
      Product.find({ status: 'active' }).sort({ createdAt: -1 }).limit(8).lean(),
      Product.find({ status: 'active', isRecommended: true })
        .sort({ soldCount: -1, discountPercentage: -1 })
        .limit(8)
        .lean(),
      req.guestSessionRef
        ? RecentlyViewed.findOne({ guestSessionReference: req.guestSessionRef }).lean()
        : Promise.resolve(null),
    ]);

  let recentlyViewed = [];
  if (recentDoc?.items?.length) {
    const ids = recentDoc.items
      .sort((a, b) => new Date(b.viewedAt) - new Date(a.viewedAt))
      .slice(0, 8)
      .map((it) => it.productId);
    const docs = await Product.find({ _id: { $in: ids }, status: 'active' }).lean();
    const map = new Map(docs.map((d) => [String(d._id), d]));
    recentlyViewed = ids.map((id) => map.get(String(id))).filter(Boolean);
  }

  // Category product counts
  const counts = await Product.aggregate([
    { $match: { status: 'active' } },
    { $group: { _id: '$categoryId', count: { $sum: 1 } } },
  ]);
  const countMap = new Map(counts.map((c) => [String(c._id), c.count]));
  const categoriesWithCounts = categories.map((cat) => ({
    ...cat,
    productCount: countMap.get(String(cat._id)) || 0,
  }));

  res.json({
    success: true,
    data: {
      banners,
      categories: categoriesWithCounts,
      featured,
      deals,
      bestSellers,
      newArrivals,
      recommended: recommended.length > 0 ? recommended : featured,
      recentlyViewed,
    },
  });
});

export const listCategories = asyncHandler(async (_req, res) => {
  const [categories, counts] = await Promise.all([
    Category.find({ status: 'active' }).sort({ displayOrder: 1, name: 1 }).lean(),
    Product.aggregate([
      { $match: { status: 'active' } },
      { $group: { _id: '$categoryId', count: { $sum: 1 } } },
    ]),
  ]);
  const countMap = new Map(counts.map((c) => [String(c._id), c.count]));
  res.json({
    success: true,
    categories: categories.map((c) => ({ ...c, productCount: countMap.get(String(c._id)) || 0 })),
  });
});

export const listProducts = asyncHandler(async (req, res) => {
  const {
    q,
    category,
    subcategory,
    brand,
    minPrice,
    maxPrice,
    minDiscount,
    minRating,
    availability,
    gender,
    size,
    color,
    featured,
    deals,
    recommended,
    sort = 'popular',
    page = '1',
    limit = '12',
  } = req.query;

  const filter = { status: 'active' };

  if (q && String(q).trim()) {
    const clean = String(q).trim();
    const rx = new RegExp(escapeRegex(clean), 'i');
    filter.$or = [
      { name: rx },
      { brand: rx },
      { categoryName: rx },
      { subcategory: rx },
      { shortDescription: rx },
      { tags: rx },
      { sku: rx },
    ];
  }

  if (category && String(category).trim()) {
    const catValues = String(category)
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const matchingCats = await Category.find({
      $or: [
        { slug: { $in: catValues.map((c) => c.toLowerCase()) } },
        { name: { $in: catValues.map((c) => new RegExp(`^${escapeRegex(c)}$`, 'i')) } },
        ...catValues.filter(isValidObjectId).map((id) => ({ _id: id })),
      ],
    }).lean();
    if (matchingCats.length > 0) {
      filter.categoryId = { $in: matchingCats.map((c) => c._id) };
    } else {
      filter.categoryName = { $in: catValues.map((c) => new RegExp(`^${escapeRegex(c)}$`, 'i')) };
    }
  }

  if (subcategory && String(subcategory).trim()) {
    const subs = String(subcategory)
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    filter.subcategory = { $in: subs.map((s) => new RegExp(`^${escapeRegex(s)}$`, 'i')) };
  }

  if (brand && String(brand).trim()) {
    const brands = String(brand)
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    filter.brand = { $in: brands.map((b) => new RegExp(`^${escapeRegex(b)}$`, 'i')) };
  }

  if (minPrice !== undefined && minPrice !== '') {
    const n = Number(minPrice);
    if (!Number.isNaN(n) && n >= 0) {
      filter.finalPrice = { ...(filter.finalPrice || {}), $gte: n };
    }
  }
  if (maxPrice !== undefined && maxPrice !== '') {
    const n = Number(maxPrice);
    if (!Number.isNaN(n) && n >= 0) {
      filter.finalPrice = { ...(filter.finalPrice || {}), $lte: n };
    }
  }

  if (minDiscount !== undefined && minDiscount !== '') {
    const n = Number(minDiscount);
    if (!Number.isNaN(n) && n > 0) {
      filter.discountPercentage = { $gte: n };
    }
  }

  if (minRating !== undefined && minRating !== '') {
    const n = Number(minRating);
    if (!Number.isNaN(n) && n > 0) {
      filter.rating = { $gte: n };
    }
  }

  if (availability === 'in_stock') {
    filter.stock = { $gt: 0 };
  } else if (availability === 'low_stock') {
    filter.$expr = { $and: [{ $gt: ['$stock', 0] }, { $lte: ['$stock', '$lowStockThreshold'] }] };
  } else if (availability === 'out_of_stock') {
    filter.stock = 0;
  }

  if (gender && String(gender).trim()) {
    const genders = String(gender)
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    filter.gender = { $in: genders.map((g) => new RegExp(`^${escapeRegex(g)}$`, 'i')) };
  }

  if (size && String(size).trim()) {
    const sizes = String(size).split(',').map((s) => s.trim()).filter(Boolean);
    filter.sizes = { $in: sizes };
  }

  if (color && String(color).trim()) {
    const colors = String(color).split(',').map((s) => s.trim()).filter(Boolean);
    filter.colors = { $in: colors.map((c) => new RegExp(`^${escapeRegex(c)}$`, 'i')) };
  }

  if (featured === 'true') filter.isFeatured = true;
  if (deals === 'true') filter.discountPercentage = { ...(filter.discountPercentage || {}), $gt: 0 };
  if (recommended === 'true') filter.isRecommended = true;

  const sortMap = {
    popular: { viewCount: -1, soldCount: -1, isFeatured: -1, createdAt: -1 },
    price_asc: { finalPrice: 1, name: 1 },
    price_desc: { finalPrice: -1, name: 1 },
    newest: { createdAt: -1 },
    rating: { rating: -1, reviewCount: -1, createdAt: -1 },
    discount: { discountPercentage: -1, finalPrice: 1 },
    best_selling: { soldCount: -1, viewCount: -1, createdAt: -1 },
  };

  const sortObj = sortMap[sort] || sortMap.popular;
  const pageNum = Math.max(1, Number.parseInt(page, 10) || 1);
  const limitNum = Math.min(48, Math.max(1, Number.parseInt(limit, 10) || 12));
  const skip = (pageNum - 1) * limitNum;

  const [products, total, facets] = await Promise.all([
    Product.find(filter).sort(sortObj).skip(skip).limit(limitNum).lean(),
    Product.countDocuments(filter),
    Product.aggregate([
      { $match: { status: 'active' } },
      {
        $facet: {
          brands: [{ $group: { _id: '$brand' } }, { $sort: { _id: 1 } }],
          sizes: [{ $unwind: '$sizes' }, { $group: { _id: '$sizes' } }, { $sort: { _id: 1 } }],
          colors: [{ $unwind: '$colors' }, { $group: { _id: '$colors' } }, { $sort: { _id: 1 } }],
          priceRange: [
            { $group: { _id: null, min: { $min: '$finalPrice' }, max: { $max: '$finalPrice' } } },
          ],
        },
      },
    ]),
  ]);

  const facetData = facets[0] || {};
  res.json({
    success: true,
    products,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.max(1, Math.ceil(total / limitNum)),
    },
    facets: {
      brands: (facetData.brands || []).map((b) => b._id).filter(Boolean),
      sizes: (facetData.sizes || []).map((s) => s._id).filter(Boolean),
      colors: (facetData.colors || []).map((c) => c._id).filter(Boolean),
      priceRange: facetData.priceRange?.[0] || { min: 0, max: 0 },
    },
  });
});

export const getProductDetail = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const query = isValidObjectId(id) ? { _id: id, status: 'active' } : { slug: id, status: 'active' };
  const product = await Product.findOne(query).lean();
  if (!product) {
    throw new AppError(404, 'Product not found.', 'PRODUCT_NOT_FOUND');
  }

  // Increment view count non-blocking and update recently viewed for guest session
  await Product.updateOne({ _id: product._id }, { $inc: { viewCount: 1 } });

  if (typeof req.ensureGuestSession === 'function') {
    req.ensureGuestSession();
  }
  if (req.guestSessionRef) {
    await RecentlyViewed.findOneAndUpdate(
      { guestSessionReference: req.guestSessionRef },
      { $pull: { items: { productId: product._id } } },
      { upsert: true }
    );
    await RecentlyViewed.updateOne(
      { guestSessionReference: req.guestSessionRef },
      {
        $push: {
          items: {
            $each: [{ productId: product._id, viewedAt: new Date() }],
            $position: 0,
            $slice: 16,
          },
        },
      }
    );
  }

  const priceLow = Math.round(product.finalPrice * 0.5);
  const priceHigh = Math.round(product.finalPrice * 1.8);

  const [reviews, relatedProducts, recommendedProducts] = await Promise.all([
    Review.find({ productId: product._id, status: 'published' })
      .sort({ createdAt: -1 })
      .lean(),
    Product.find({
      _id: { $ne: product._id },
      status: 'active',
      $or: [
        ...(product.subcategory ? [{ subcategory: product.subcategory }] : []),
        { categoryId: product.categoryId },
      ],
    })
      .sort({ soldCount: -1, discountPercentage: -1 })
      .limit(4)
      .lean(),
    Product.find({
      _id: { $ne: product._id },
      status: 'active',
      $or: [
        { isRecommended: true, categoryId: product.categoryId },
        { finalPrice: { $gte: priceLow, $lte: priceHigh }, gender: product.gender },
        ...(product.tags?.length ? [{ tags: { $in: product.tags } }] : []),
      ],
    })
      .sort({ isRecommended: -1, soldCount: -1, discountPercentage: -1 })
      .limit(6)
      .lean(),
  ]);

  // Also check if current guest session has a delivered unreviewed order for this product
  let reviewEligibility = { canReview: false, orderNumber: null };
  if (req.guestSessionRef) {
    const eligibleOrder = await Orders.findOne({
      guestSessionReference: req.guestSessionRef,
      orderStatus: 'Delivered',
      items: { $elemMatch: { productId: product._id, reviewed: { $ne: true } } },
    })
      .sort({ deliveredAt: -1 })
      .select('orderNumber')
      .lean();
    if (eligibleOrder) {
      reviewEligibility = { canReview: true, orderNumber: eligibleOrder.orderNumber };
    }
  }

  res.json({
    success: true,
    product,
    reviews,
    relatedProducts,
    recommendedProducts,
    reviewEligibility,
  });
});

export const getRecommendations = asyncHandler(async (req, res) => {
  const { category, subcategory, maxPrice, excludeId, limit = '8' } = req.query;
  const maxN = Math.min(20, Math.max(1, Number.parseInt(limit, 10) || 8));

  const filter = { status: 'active' };
  if (excludeId && isValidObjectId(excludeId)) {
    filter._id = { $ne: excludeId };
  }

  const orClauses = [{ isRecommended: true }];
  if (category) {
    orClauses.push({ categoryName: new RegExp(escapeRegex(String(category)), 'i') });
  }
  if (subcategory) {
    orClauses.push({ subcategory: new RegExp(escapeRegex(String(subcategory)), 'i') });
  }
  filter.$or = orClauses;

  if (maxPrice && !Number.isNaN(Number(maxPrice))) {
    filter.finalPrice = { $lte: Number(maxPrice) };
  }

  // Transparent rule-based recommendation scoring:
  // Prioritizes matching subcategory, isRecommended flag, popular/sold count, and active discount
  const products = await Product.find(filter)
    .sort({ isRecommended: -1, discountPercentage: -1, soldCount: -1, viewCount: -1 })
    .limit(maxN)
    .lean();

  res.json({
    success: true,
    basis: [
      category ? `Category: ${category}` : null,
      subcategory ? `Subcategory: ${subcategory}` : null,
      maxPrice ? `Budget up to Rp ${Number(maxPrice).toLocaleString('en-US')}` : null,
      'Featured picks & active savings',
    ].filter(Boolean),
    products,
  });
});
