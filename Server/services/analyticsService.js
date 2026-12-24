import { Orders, Product, Customer, ActivityLog } from '../models/index.js';
import { parseDateRangeJakarta } from '../utils/helpers.js';

export async function getDashboardAnalytics({ range = 'last30', startDate, endDate }) {
  const { startDate: start, endDate: end, label } = parseDateRangeJakarta(range, startDate, endDate);
  const dateFilter = start && end ? { createdAt: { $gte: start, $lte: end } } : {};

  // Recognized revenue: completed/paid orders minus refunds (excludes Cancelled/Returned)
  const revenueMatch = {
    ...dateFilter,
    paymentStatus: 'paid',
    orderStatus: { $nin: ['Cancelled', 'Returned'] },
  };

  const [
    orderSummaryAgg,
    revenueAgg,
    productInventoryAgg,
    totalCustomers,
    statusDistAgg,
    dailyTrendAgg,
    monthlyTrendAgg,
    categorySalesAgg,
    topProductsAgg,
    recentOrders,
    lowStockProducts,
    latestActivity,
  ] = await Promise.all([
    Orders.aggregate([
      { $match: dateFilter },
      {
        $group: {
          _id: null,
          totalOrders: { $sum: 1 },
          pendingOrders: {
            $sum: { $cond: [{ $in: ['$orderStatus', ['Pending', 'Confirmed', 'Processing', 'Packed']] }, 1, 0] },
          },
          deliveredOrders: {
            $sum: { $cond: [{ $eq: ['$orderStatus', 'Delivered'] }, 1, 0] },
          },
          cancelledOrders: {
            $sum: { $cond: [{ $eq: ['$orderStatus', 'Cancelled'] }, 1, 0] },
          },
        },
      },
    ]),
    Orders.aggregate([
      { $match: revenueMatch },
      {
        $group: {
          _id: null,
          grossPaidRevenue: { $sum: { $subtract: ['$grandTotal', { $ifNull: ['$refundAmount', 0] }] } },
          productRevenue: {
            $sum: { $subtract: [{ $subtract: ['$grandTotal', '$shippingCost'] }, { $ifNull: ['$refundAmount', 0] }] },
          },
          paidOrderCount: { $sum: 1 },
        },
      },
    ]),
    Product.aggregate([
      { $match: { status: { $ne: 'archived' } } },
      {
        $group: {
          _id: null,
          totalProducts: { $sum: 1 },
          activeProducts: { $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] } },
          lowStockCount: {
            $sum: {
              $cond: [
                { $and: [{ $gt: ['$stock', 0] }, { $lte: ['$stock', '$lowStockThreshold'] }] },
                1,
                0,
              ],
            },
          },
          outOfStockCount: { $sum: { $cond: [{ $eq: ['$stock', 0] }, 1, 0] } },
          inStockCount: {
            $sum: { $cond: [{ $gt: ['$stock', '$lowStockThreshold'] }, 1, 0] },
          },
          inventoryValue: { $sum: { $multiply: ['$stock', '$finalPrice'] } },
          inventoryCostValue: { $sum: { $multiply: ['$stock', '$costPrice'] } },
        },
      },
    ]),
    Customer.countDocuments(start && end ? { createdAt: { $gte: start, $lte: end } } : {}),
    Orders.aggregate([
      { $match: dateFilter },
      { $group: { _id: '$orderStatus', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    Orders.aggregate([
      { $match: { ...dateFilter, orderStatus: { $nin: ['Cancelled', 'Returned'] } } },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: 'Asia/Jakarta' },
          },
          revenue: {
            $sum: {
              $cond: [
                { $eq: ['$paymentStatus', 'paid'] },
                { $subtract: ['$grandTotal', { $ifNull: ['$refundAmount', 0] }] },
                0,
              ],
            },
          },
          orders: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Orders.aggregate([
      { $match: { orderStatus: { $nin: ['Cancelled', 'Returned'] } } },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m', date: '$createdAt', timezone: 'Asia/Jakarta' },
          },
          revenue: {
            $sum: {
              $cond: [
                { $eq: ['$paymentStatus', 'paid'] },
                { $subtract: ['$grandTotal', { $ifNull: ['$refundAmount', 0] }] },
                0,
              ],
            },
          },
          orders: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
      { $limit: 12 },
    ]),
    Orders.aggregate([
      { $match: revenueMatch },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.categoryName',
          revenue: { $sum: '$items.lineTotal' },
          units: { $sum: '$items.quantity' },
        },
      },
      { $sort: { revenue: -1 } },
      { $limit: 8 },
    ]),
    Orders.aggregate([
      { $match: { ...dateFilter, orderStatus: { $nin: ['Cancelled', 'Returned'] } } },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.productId',
          name: { $first: '$items.name' },
          sku: { $first: '$items.sku' },
          image: { $first: '$items.image' },
          categoryName: { $first: '$items.categoryName' },
          unitsSold: { $sum: '$items.quantity' },
          revenue: { $sum: '$items.lineTotal' },
        },
      },
      { $sort: { unitsSold: -1, revenue: -1 } },
      { $limit: 6 },
    ]),
    Orders.find(dateFilter)
      .sort({ createdAt: -1 })
      .limit(6)
      .select('orderNumber customerSnapshot grandTotal paymentMethod paymentStatus orderStatus createdAt items')
      .lean(),
    Product.find({
      status: 'active',
      $expr: { $lte: ['$stock', '$lowStockThreshold'] },
    })
      .sort({ stock: 1 })
      .limit(8)
      .select('name sku categoryName stock lowStockThreshold mainImg finalPrice')
      .lean(),
    ActivityLog.find().sort({ createdAt: -1 }).limit(8).lean(),
  ]);

  const orderSummary = orderSummaryAgg[0] || {
    totalOrders: 0,
    pendingOrders: 0,
    deliveredOrders: 0,
    cancelledOrders: 0,
  };
  const rev = revenueAgg[0] || { grossPaidRevenue: 0, productRevenue: 0, paidOrderCount: 0 };
  const inv = productInventoryAgg[0] || {
    totalProducts: 0,
    activeProducts: 0,
    lowStockCount: 0,
    outOfStockCount: 0,
    inStockCount: 0,
    inventoryValue: 0,
    inventoryCostValue: 0,
  };

  const averageOrderValue =
    rev.paidOrderCount > 0 ? Math.round(rev.grossPaidRevenue / rev.paidOrderCount) : 0;

  return {
    period: { range, label, timezone: 'Asia/Jakarta', startDate: start, endDate: end },
    kpis: {
      totalRevenue: rev.grossPaidRevenue,
      productRevenue: rev.productRevenue,
      totalOrders: orderSummary.totalOrders,
      totalProducts: inv.totalProducts,
      totalCustomers,
      pendingOrders: orderSummary.pendingOrders,
      deliveredOrders: orderSummary.deliveredOrders,
      cancelledOrders: orderSummary.cancelledOrders,
      lowStockProducts: inv.lowStockCount,
      outOfStockProducts: inv.outOfStockCount,
      averageOrderValue,
      totalInventoryValue: inv.inventoryValue,
      inventoryCostValue: inv.inventoryCostValue,
      paidOrdersCount: rev.paidOrderCount,
    },
    charts: {
      dailySalesTrend: dailyTrendAgg.map((d) => ({
        date: d._id,
        revenue: d.revenue,
        orders: d.orders,
      })),
      monthlyRevenueTrend: monthlyTrendAgg.map((d) => ({
        month: d._id,
        revenue: d.revenue,
        orders: d.orders,
      })),
      salesByCategory: categorySalesAgg.map((d) => ({
        category: d._id || 'Uncategorized',
        revenue: d.revenue,
        units: d.units,
      })),
      orderStatusDistribution: statusDistAgg.map((d) => ({
        status: d._id,
        count: d.count,
      })),
      inventoryAvailability: [
        { name: 'In Stock', value: inv.inStockCount, color: '#14B8A6' },
        { name: 'Low Stock', value: inv.lowStockCount, color: '#F59E0B' },
        { name: 'Out of Stock', value: inv.outOfStockCount, color: '#DC2626' },
      ],
      topSellingProducts: topProductsAgg,
    },
    recentOrders,
    lowStockProducts,
    latestActivity,
  };
}
