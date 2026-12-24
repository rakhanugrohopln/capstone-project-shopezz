import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, Link } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext.jsx';
import { StoreProvider } from './context/StoreContext.jsx';
import ProtectedAdminRoute from './routes/ProtectedAdminRoute.jsx';

import StorefrontLayout from './components/layout/StorefrontLayout.jsx';
import AdminLayout from './components/layout/AdminLayout.jsx';

import HomePage from './pages/storefront/HomePage.jsx';
import ProductsPage from './pages/storefront/ProductsPage.jsx';
import CategoriesPage from './pages/storefront/CategoriesPage.jsx';
import ProductDetailsPage from './pages/storefront/ProductDetailsPage.jsx';
import CartPage from './pages/storefront/CartPage.jsx';
import CheckoutPage from './pages/storefront/CheckoutPage.jsx';
import OrderConfirmationPage from './pages/storefront/OrderConfirmationPage.jsx';
import MyOrdersPage from './pages/storefront/MyOrdersPage.jsx';
import TrackOrderPage from './pages/storefront/TrackOrderPage.jsx';
import WishlistPage from './pages/storefront/WishlistPage.jsx';
import ComparePage from './pages/storefront/ComparePage.jsx';

import AdminLoginPage from './pages/authentication/AdminLoginPage.jsx';
import AdminDashboardPage from './pages/admin/AdminDashboardPage.jsx';
import AdminAnalyticsPage from './pages/admin/AdminAnalyticsPage.jsx';
import AdminProductsPage from './pages/admin/AdminProductsPage.jsx';
import AdminProductFormPage from './pages/admin/AdminProductFormPage.jsx';
import AdminCategoriesPage from './pages/admin/AdminCategoriesPage.jsx';
import AdminInventoryPage from './pages/admin/AdminInventoryPage.jsx';
import AdminPromotionsPage from './pages/admin/AdminPromotionsPage.jsx';
import AdminBannersPage from './pages/admin/AdminBannersPage.jsx';
import AdminOrdersPage from './pages/admin/AdminOrdersPage.jsx';
import AdminOrderDetailPage from './pages/admin/AdminOrderDetailPage.jsx';
import AdminCustomersPage from './pages/admin/AdminCustomersPage.jsx';
import AdminReviewsPage from './pages/admin/AdminReviewsPage.jsx';
import AdminReportsPage from './pages/admin/AdminReportsPage.jsx';
import {
  AdminNotificationsPage,
  AdminActivityLogsPage,
  AdminSettingsPage,
  AdminProfilePage,
  AdminChangePasswordPage,
} from './pages/admin/AdminSystemPages.jsx';

function NotFoundPage() {
  return (
    <div className="max-w-xl mx-auto px-4 py-20 text-center">
      <h1 className="text-4xl font-extrabold text-store-primary">404</h1>
      <p className="mt-2 text-lg font-bold text-store-text">Page not found</p>
      <p className="mt-1 text-sm text-store-muted">The page you are looking for does not exist.</p>
      <Link to="/" className="mt-5 inline-block px-5 py-2.5 rounded-xl bg-store-primary text-white text-sm font-bold">
        Return to ShopEZ Home
      </Link>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <StoreProvider>
          <Toaster position="top-right" toastOptions={{ duration: 3500 }} />
          <Routes>
            {/* Public Customer Storefront (Guest Access — No Login Required) */}
            <Route element={<StorefrontLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/products" element={<ProductsPage />} />
              <Route path="/products/:id" element={<ProductDetailsPage />} />
              <Route path="/categories" element={<CategoriesPage />} />
              <Route path="/cart" element={<CartPage />} />
              <Route path="/checkout" element={<CheckoutPage />} />
              <Route path="/order-confirmation/:orderNumber" element={<OrderConfirmationPage />} />
              <Route path="/my-orders" element={<MyOrdersPage />} />
              <Route path="/track-order" element={<TrackOrderPage />} />
              <Route path="/wishlist" element={<WishlistPage />} />
              <Route path="/compare" element={<ComparePage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>

            {/* Administrator-Only Login (No public customer registration/login) */}
            <Route path="/admin/login" element={<AdminLoginPage />} />
            <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />

            {/* Protected Administrator Dashboard */}
            <Route
              path="/admin"
              element={
                <ProtectedAdminRoute>
                  <AdminLayout />
                </ProtectedAdminRoute>
              }
            >
              <Route path="dashboard" element={<AdminDashboardPage />} />
              <Route path="analytics" element={<AdminAnalyticsPage />} />

              <Route path="products" element={<AdminProductsPage />} />
              <Route path="products/new" element={<AdminProductFormPage />} />
              <Route path="products/:id/edit" element={<AdminProductFormPage />} />
              <Route path="categories" element={<AdminCategoriesPage />} />
              <Route path="inventory" element={<AdminInventoryPage />} />
              <Route path="promotions" element={<AdminPromotionsPage />} />
              <Route path="banners" element={<AdminBannersPage />} />

              <Route path="orders" element={<AdminOrdersPage statusFilter="all" heading="All Orders" />} />
              <Route path="orders/pending" element={<AdminOrdersPage statusFilter="Pending" heading="Pending Orders" />} />
              <Route path="orders/processing" element={<AdminOrdersPage statusFilter="processing_group" heading="Processing Orders" />} />
              <Route path="orders/shipped" element={<AdminOrdersPage statusFilter="shipped_group" heading="Shipped Orders" />} />
              <Route path="orders/delivered" element={<AdminOrdersPage statusFilter="Delivered" heading="Delivered Orders" />} />
              <Route path="orders/cancelled" element={<AdminOrdersPage statusFilter="Cancelled" heading="Cancelled Orders" />} />
              <Route path="orders/returns" element={<AdminOrdersPage statusFilter="Returned" heading="Returns" />} />
              <Route path="orders/:id" element={<AdminOrderDetailPage />} />

              <Route path="customers" element={<AdminCustomersPage />} />
              <Route path="customer-activity" element={<AdminCustomersPage activityMode />} />
              <Route path="reviews" element={<AdminReviewsPage />} />

              <Route path="reports/sales" element={<AdminReportsPage type="sales" heading="Sales Report" />} />
              <Route path="reports/products" element={<AdminReportsPage type="products" heading="Product Report" />} />
              <Route path="reports/inventory" element={<AdminReportsPage type="inventory" heading="Inventory Report" />} />
              <Route path="reports/customers" element={<AdminReportsPage type="customers" heading="Customer Report" />} />

              <Route path="notifications" element={<AdminNotificationsPage />} />
              <Route path="activity-logs" element={<AdminActivityLogsPage />} />
              <Route path="settings" element={<AdminSettingsPage />} />
              <Route path="profile" element={<AdminProfilePage />} />
              <Route path="change-password" element={<AdminChangePasswordPage />} />
            </Route>
          </Routes>
        </StoreProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
