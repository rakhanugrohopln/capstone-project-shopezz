import { Router } from 'express';
import { requireAdmin } from '../middleware/authMiddleware.js';
import { uploadImages } from '../middleware/upload.js';
import {
  adminListProducts,
  adminGetProduct,
  adminCreateProduct,
  adminUpdateProduct,
  adminDuplicateProduct,
  adminArchiveProduct,
  adminRestoreProduct,
  adminExportProductsCsv,
  adminUploadMedia,
  adminGetInventory,
  adminAdjustInventory,
  adminListOrders,
  adminGetOrder,
  adminUpdateOrderStatus,
  adminUpdateOrderPayment,
  adminExportOrdersCsv,
  adminListCategories,
  adminCreateCategory,
  adminUpdateCategory,
  adminDeleteCategory,
  adminListBanners,
  adminCreateBanner,
  adminUpdateBanner,
  adminDeleteBanner,
  adminListPromotions,
  adminCreatePromotion,
  adminUpdatePromotion,
  adminDeletePromotion,
  adminListCustomers,
  adminGetCustomer,
  adminListReviews,
  adminToggleReviewStatus,
  adminListNotifications,
  adminMarkNotificationRead,
  adminMarkAllNotificationsRead,
  adminListActivityLogs,
  adminGetSettings,
  adminUpdateSettings,
  adminUpdateProfile,
} from '../controllers/adminController.js';
import {
  getDashboard,
  getSalesAnalytics,
  getProductsAnalytics,
  getCustomersAnalytics,
  getInventoryAnalytics,
  getReportData,
  exportReport,
} from '../controllers/adminReportsController.js';

const router = Router();

// Every route under /api/admin strictly requires authenticated admin session
router.use(requireAdmin);

// Dashboard & analytics
router.get('/dashboard', getDashboard);
router.get('/analytics/sales', getSalesAnalytics);
router.get('/analytics/products', getProductsAnalytics);
router.get('/analytics/customers', getCustomersAnalytics);
router.get('/analytics/inventory', getInventoryAnalytics);

// Reports & exports
router.get('/reports/:type', getReportData);
router.get('/reports/:type/export', exportReport);

// Media upload
router.post('/upload', uploadImages.array('images', 6), adminUploadMedia);

// Products
router.get('/products/export/csv', adminExportProductsCsv);
router.get('/products', adminListProducts);
router.get('/products/:id', adminGetProduct);
router.post('/products', adminCreateProduct);
router.patch('/products/:id', adminUpdateProduct);
router.post('/products/:id/duplicate', adminDuplicateProduct);
router.patch('/products/:id/restore', adminRestoreProduct);
router.delete('/products/:id', adminArchiveProduct);

// Inventory
router.get('/inventory', adminGetInventory);
router.post('/inventory/:id/adjust', adminAdjustInventory);

// Orders
router.get('/orders/export/csv', adminExportOrdersCsv);
router.get('/orders', adminListOrders);
router.get('/orders/:id', adminGetOrder);
router.patch('/orders/:id/status', adminUpdateOrderStatus);
router.patch('/orders/:id/payment', adminUpdateOrderPayment);

// Categories
router.get('/categories', adminListCategories);
router.post('/categories', adminCreateCategory);
router.patch('/categories/:id', adminUpdateCategory);
router.delete('/categories/:id', adminDeleteCategory);

// Banners
router.get('/banners', adminListBanners);
router.post('/banners', adminCreateBanner);
router.patch('/banners/:id', adminUpdateBanner);
router.delete('/banners/:id', adminDeleteBanner);

// Promotions / discounts
router.get('/promotions', adminListPromotions);
router.post('/promotions', adminCreatePromotion);
router.patch('/promotions/:id', adminUpdatePromotion);
router.delete('/promotions/:id', adminDeletePromotion);

// Customers & Reviews
router.get('/customers', adminListCustomers);
router.get('/customers/:id', adminGetCustomer);
router.get('/reviews', adminListReviews);
router.patch('/reviews/:id/toggle', adminToggleReviewStatus);

// Notifications, activity logs, settings, profile
router.get('/notifications', adminListNotifications);
router.patch('/notifications/read-all', adminMarkAllNotificationsRead);
router.patch('/notifications/:id/read', adminMarkNotificationRead);
router.get('/activity-logs', adminListActivityLogs);
router.get('/settings', adminGetSettings);
router.patch('/settings', adminUpdateSettings);
router.patch('/profile', adminUpdateProfile);

export default router;
