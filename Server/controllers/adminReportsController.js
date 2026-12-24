import { Orders, Product, Customer, Promotion } from '../models/index.js';
import { AppError, asyncHandler, formatRupiah, parseDateRangeJakarta } from '../utils/helpers.js';
import { getDashboardAnalytics } from '../services/analyticsService.js';
import { buildCsvReport, buildExcelReport } from '../services/exportService.js';

export const getDashboard = asyncHandler(async (req, res) => {
  const data = await getDashboardAnalytics({
    range: req.query.range || 'last30',
    startDate: req.query.startDate,
    endDate: req.query.endDate,
  });
  res.json({ success: true, ...data });
});

export const getSalesAnalytics = asyncHandler(async (req, res) => {
  const data = await getDashboardAnalytics({
    range: req.query.range || 'last30',
    startDate: req.query.startDate,
    endDate: req.query.endDate,
  });
  res.json({ success: true, period: data.period, kpis: data.kpis, charts: data.charts });
});

export const getProductsAnalytics = asyncHandler(async (_req, res) => {
  const [byCategory, topStockValue, lowStock] = await Promise.all([
    Product.aggregate([
      { $match: { status: { $ne: 'archived' } } },
      {
        $group: {
          _id: '$categoryName',
          productCount: { $sum: 1 },
          totalStock: { $sum: '$stock' },
          inventoryValue: { $sum: { $multiply: ['$stock', '$finalPrice'] } },
          avgDiscount: { $avg: '$discountPercentage' },
        },
      },
      { $sort: { inventoryValue: -1 } },
    ]),
    Product.find({ status: { $ne: 'archived' } })
      .sort({ soldCount: -1, viewCount: -1 })
      .limit(10)
      .select('name sku categoryName finalPrice stock soldCount viewCount rating reviewCount')
      .lean(),
    Product.find({
      status: 'active',
      $expr: { $lte: ['$stock', '$lowStockThreshold'] },
    })
      .sort({ stock: 1 })
      .select('name sku categoryName stock lowStockThreshold')
      .lean(),
  ]);
  res.json({ success: true, byCategory, topProducts: topStockValue, lowStock });
});

export const getCustomersAnalytics = asyncHandler(async (_req, res) => {
  const [summary, topCustomers, byCity] = await Promise.all([
    Customer.aggregate([
      {
        $group: {
          _id: null,
          totalCustomers: { $sum: 1 },
          repeatCustomers: { $sum: { $cond: [{ $gt: ['$totalOrders', 1] }, 1, 0] } },
          totalLifetimeSpending: { $sum: '$totalSpending' },
        },
      },
    ]),
    Customer.find().sort({ totalSpending: -1 }).limit(10).lean(),
    Customer.aggregate([
      { $group: { _id: '$city', count: { $sum: 1 }, spending: { $sum: '$totalSpending' } } },
      { $sort: { spending: -1 } },
      { $limit: 10 },
    ]),
  ]);
  res.json({
    success: true,
    summary: summary[0] || { totalCustomers: 0, repeatCustomers: 0, totalLifetimeSpending: 0 },
    topCustomers,
    byCity,
  });
});

export const getInventoryAnalytics = asyncHandler(async (_req, res) => {
  const products = await Product.find({ status: { $ne: 'archived' } })
    .select('name sku categoryName stock lowStockThreshold costPrice finalPrice')
    .lean();
  const totalValue = products.reduce((a, p) => a + p.stock * p.finalPrice, 0);
  const totalCost = products.reduce((a, p) => a + p.stock * p.costPrice, 0);
  const outOfStock = products.filter((p) => p.stock === 0);
  const lowStock = products.filter((p) => p.stock > 0 && p.stock <= p.lowStockThreshold);
  res.json({
    success: true,
    summary: {
      totalSkus: products.length,
      totalUnits: products.reduce((a, p) => a + p.stock, 0),
      totalValue,
      totalCost,
      potentialMargin: totalValue - totalCost,
      outOfStockCount: outOfStock.length,
      lowStockCount: lowStock.length,
    },
    outOfStock,
    lowStock,
  });
});

async function buildReportPayload(type, query) {
  const { startDate, endDate, label } = parseDateRangeJakarta(
    query.range || 'all',
    query.startDate,
    query.endDate
  );
  const dateFilter = startDate && endDate ? { createdAt: { $gte: startDate, $lte: endDate } } : {};

  if (type === 'sales' || type === 'revenue') {
    const orders = await Orders.find(dateFilter).sort({ createdAt: -1 }).lean();
    const paidOrders = orders.filter(
      (o) => o.paymentStatus === 'paid' && !['Cancelled', 'Returned'].includes(o.orderStatus)
    );
    const recognizedRevenue = paidOrders.reduce((a, o) => a + (o.grandTotal - (o.refundAmount || 0)), 0);
    const productRevenue = paidOrders.reduce(
      (a, o) => a + (o.grandTotal - o.shippingCost - (o.refundAmount || 0)),
      0
    );
    return {
      title: type === 'revenue' ? 'Revenue Report' : 'Sales Performance Report',
      periodLabel: label,
      summaryRows: [
        ['Total Orders', orders.length],
        ['Qualifying Paid Orders', paidOrders.length],
        ['Recognized Revenue (IDR)', recognizedRevenue],
        ['Product Revenue Excl. Shipping (IDR)', productRevenue],
      ],
      columns: [
        { key: 'orderNumber', label: 'Order Number', width: 24 },
        { key: 'orderDate', label: 'Date', width: 22 },
        { key: 'customer', label: 'Customer', width: 20 },
        { key: 'status', label: 'Order Status', width: 16 },
        { key: 'paymentStatus', label: 'Payment Status', width: 15 },
        { key: 'subtotal', label: 'Gross Subtotal', width: 16 },
        { key: 'discount', label: 'Total Discount', width: 16 },
        { key: 'shipping', label: 'Delivery', width: 14 },
        { key: 'grandTotal', label: 'Grand Total', width: 16 },
      ],
      rows: orders.map((o) => ({
        orderNumber: o.orderNumber,
        orderDate: new Date(o.createdAt).toLocaleString('en-US', { timeZone: 'Asia/Jakarta' }),
        customer: o.customerSnapshot?.name || '',
        status: o.orderStatus,
        paymentStatus: o.paymentStatus,
        subtotal: o.subtotal,
        discount: o.totalDiscount,
        shipping: o.shippingCost,
        grandTotal: o.grandTotal,
      })),
    };
  }

  if (type === 'products') {
    const products = await Product.find({ status: { $ne: 'archived' } }).sort({ soldCount: -1, name: 1 }).lean();
    return {
      title: 'Product Sales Report',
      periodLabel: 'Catalog Snapshot',
      summaryRows: [
        ['Total Products', products.length],
        ['Total Units Sold', products.reduce((a, p) => a + (p.soldCount || 0), 0)],
        ['Total Catalog Views', products.reduce((a, p) => a + (p.viewCount || 0), 0)],
      ],
      columns: [
        { key: 'sku', label: 'SKU', width: 16 },
        { key: 'name', label: 'Product Name', width: 30 },
        { key: 'category', label: 'Category', width: 22 },
        { key: 'brand', label: 'Brand', width: 18 },
        { key: 'finalPrice', label: 'Selling Price', width: 16 },
        { key: 'discount', label: 'Discount (%)', width: 12 },
        { key: 'soldCount', label: 'Units Sold', width: 12 },
        { key: 'stock', label: 'Remaining Stock', width: 14 },
        { key: 'rating', label: 'Rating', width: 10 },
      ],
      rows: products.map((p) => ({
        sku: p.sku,
        name: p.name,
        category: p.categoryName,
        brand: p.brand,
        finalPrice: p.finalPrice,
        discount: p.discountPercentage,
        soldCount: p.soldCount,
        stock: p.stock,
        rating: p.reviewCount > 0 ? p.rating : 'No reviews',
      })),
    };
  }

  if (type === 'inventory') {
    const products = await Product.find({ status: { $ne: 'archived' } }).sort({ stock: 1, name: 1 }).lean();
    const totalVal = products.reduce((a, p) => a + p.stock * p.finalPrice, 0);
    return {
      title: 'Inventory Valuation Report',
      periodLabel: 'Current Snapshot',
      summaryRows: [
        ['Total SKUs', products.length],
        ['Total Units', products.reduce((a, p) => a + p.stock, 0)],
        ['Total Inventory Value (IDR)', totalVal],
        ['Low Stock SKUs', products.filter((p) => p.stock > 0 && p.stock <= p.lowStockThreshold).length],
        ['Out of Stock SKUs', products.filter((p) => p.stock === 0).length],
      ],
      columns: [
        { key: 'sku', label: 'SKU', width: 16 },
        { key: 'name', label: 'Product Name', width: 30 },
        { key: 'category', label: 'Category', width: 22 },
        { key: 'stock', label: 'Available Stock', width: 14 },
        { key: 'threshold', label: 'Reorder Threshold', width: 16 },
        { key: 'unitPrice', label: 'Unit Price', width: 15 },
        { key: 'stockValue', label: 'Stock Value', width: 18 },
        { key: 'state', label: 'Health', width: 14 },
      ],
      rows: products.map((p) => ({
        sku: p.sku,
        name: p.name,
        category: p.categoryName,
        stock: p.stock,
        threshold: p.lowStockThreshold,
        unitPrice: p.finalPrice,
        stockValue: p.stock * p.finalPrice,
        state: p.stock === 0 ? 'Out of Stock' : p.stock <= p.lowStockThreshold ? 'Low Stock' : 'In Stock',
      })),
    };
  }

  if (type === 'customers') {
    const customers = await Customer.find(dateFilter).sort({ totalSpending: -1 }).lean();
    return {
      title: 'Customer Purchase Report',
      periodLabel: label,
      summaryRows: [
        ['Total Customers', customers.length],
        ['Total Orders', customers.reduce((a, c) => a + c.totalOrders, 0)],
        ['Cumulative Spending (IDR)', customers.reduce((a, c) => a + c.totalSpending, 0)],
      ],
      columns: [
        { key: 'name', label: 'Customer Name', width: 24 },
        { key: 'email', label: 'Email', width: 26 },
        { key: 'phone', label: 'Phone', width: 18 },
        { key: 'city', label: 'City', width: 18 },
        { key: 'totalOrders', label: 'Orders', width: 10 },
        { key: 'totalSpending', label: 'Total Spending', width: 18 },
        { key: 'lastPurchase', label: 'Last Purchase', width: 22 },
      ],
      rows: customers.map((c) => ({
        name: c.name,
        email: c.email,
        phone: c.phone,
        city: c.city,
        totalOrders: c.totalOrders,
        totalSpending: c.totalSpending,
        lastPurchase: c.lastPurchaseAt
          ? new Date(c.lastPurchaseAt).toLocaleString('en-US', { timeZone: 'Asia/Jakarta' })
          : '-',
      })),
    };
  }

  if (type === 'promotions') {
    const promos = await Promotion.find().sort({ createdAt: -1 }).lean();
    return {
      title: 'Discounts and Promotions Report',
      periodLabel: 'All Campaigns',
      summaryRows: [
        ['Total Promotions', promos.length],
        ['Active Campaigns', promos.filter((p) => p.status === 'active').length],
      ],
      columns: [
        { key: 'name', label: 'Campaign', width: 24 },
        { key: 'code', label: 'Promo Code', width: 16 },
        { key: 'type', label: 'Type', width: 12 },
        { key: 'value', label: 'Discount', width: 16 },
        { key: 'usedCount', label: 'Used', width: 10 },
        { key: 'status', label: 'Status', width: 12 },
      ],
      rows: promos.map((p) => ({
        name: p.name,
        code: p.code || '-',
        type: p.type,
        value: p.discountType === 'percentage' ? `${p.discountValue}%` : formatRupiah(p.discountValue),
        usedCount: p.usedCount,
        status: p.status,
      })),
    };
  }

  throw new AppError(400, `Unsupported report type: ${type}`, 'INVALID_REPORT');
}

export const getReportData = asyncHandler(async (req, res) => {
  const payload = await buildReportPayload(req.params.type, req.query);
  res.json({ success: true, report: payload });
});

export const exportReport = asyncHandler(async (req, res) => {
  const { type } = req.params;
  const format = (req.query.format || 'csv').toLowerCase();
  const payload = await buildReportPayload(type, req.query);

  if (format === 'xlsx' || format === 'excel') {
    const buffer = await buildExcelReport(payload);
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader('Content-Disposition', `attachment; filename="shopez-${type}-report.xlsx"`);
    return res.send(Buffer.from(buffer));
  }

  const csv = buildCsvReport(payload);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="shopez-${type}-report.csv"`);
  return res.send(csv);
});
