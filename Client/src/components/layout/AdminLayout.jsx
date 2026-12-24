import React, { useState, useEffect, useCallback } from 'react';
import { Link, NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  TrendingUp,
  Package,
  PlusSquare,
  FolderTree,
  Boxes,
  Percent,
  Image,
  ShoppingBag,
  Clock,
  RefreshCw,
  Truck,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Users,
  Activity,
  MessageSquareText,
  FileBarChart2,
  Bell,
  ScrollText,
  Settings,
  UserCog,
  KeyRound,
  ExternalLink,
  LogOut,
  Menu,
  X,
  ChevronRight,
} from 'lucide-react';
import BrandLogo from '../common/BrandLogo.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { api } from '../../services/api.js';
import { formatDateTime } from '../../utils/format.js';

const SIDEBAR_GROUPS = [
  {
    label: 'OVERVIEW',
    items: [
      { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/admin/analytics', label: 'Sales Analytics', icon: TrendingUp },
    ],
  },
  {
    label: 'CATALOG MANAGEMENT',
    items: [
      { to: '/admin/products', label: 'All Products', icon: Package, end: true },
      { to: '/admin/products/new', label: 'Add New Product', icon: PlusSquare },
      { to: '/admin/categories', label: 'Categories', icon: FolderTree },
      { to: '/admin/inventory', label: 'Inventory', icon: Boxes },
      { to: '/admin/promotions', label: 'Discounts and Promotions', icon: Percent },
      { to: '/admin/banners', label: 'Banner Management', icon: Image },
    ],
  },
  {
    label: 'ORDER MANAGEMENT',
    items: [
      { to: '/admin/orders', label: 'All Orders', icon: ShoppingBag, end: true },
      { to: '/admin/orders/pending', label: 'Pending Orders', icon: Clock },
      { to: '/admin/orders/processing', label: 'Processing Orders', icon: RefreshCw },
      { to: '/admin/orders/shipped', label: 'Shipped Orders', icon: Truck },
      { to: '/admin/orders/delivered', label: 'Delivered Orders', icon: CheckCircle2 },
      { to: '/admin/orders/cancelled', label: 'Cancelled Orders', icon: XCircle },
      { to: '/admin/orders/returns', label: 'Returns', icon: RotateCcw },
    ],
  },
  {
    label: 'CUSTOMER MANAGEMENT',
    items: [
      { to: '/admin/customers', label: 'Customers', icon: Users },
      { to: '/admin/customer-activity', label: 'Customer Activity', icon: Activity },
      { to: '/admin/reviews', label: 'Product Reviews', icon: MessageSquareText },
    ],
  },
  {
    label: 'REPORTS',
    items: [
      { to: '/admin/reports/sales', label: 'Sales Report', icon: FileBarChart2 },
      { to: '/admin/reports/products', label: 'Product Report', icon: FileBarChart2 },
      { to: '/admin/reports/inventory', label: 'Inventory Report', icon: FileBarChart2 },
      { to: '/admin/reports/customers', label: 'Customer Report', icon: FileBarChart2 },
    ],
  },
  {
    label: 'SYSTEM',
    items: [
      { to: '/admin/notifications', label: 'Notifications', icon: Bell },
      { to: '/admin/activity-logs', label: 'Activity Logs', icon: ScrollText },
      { to: '/admin/settings', label: 'Store Settings', icon: Settings },
      { to: '/admin/profile', label: 'Administrator Profile', icon: UserCog },
      { to: '/admin/change-password', label: 'Change Password', icon: KeyRound },
    ],
  },
];

function getBreadcrumbTitle(pathname) {
  for (const g of SIDEBAR_GROUPS) {
    const match = g.items.find((it) => it.to === pathname);
    if (match) return { group: g.label, title: match.label };
  }
  if (pathname.startsWith('/admin/products/') && pathname.endsWith('/edit')) {
    return { group: 'CATALOG MANAGEMENT', title: 'Edit Product' };
  }
  if (pathname.startsWith('/admin/orders/')) {
    return { group: 'ORDER MANAGEMENT', title: 'Order Details' };
  }
  return { group: 'ADMINISTRATION', title: 'Overview' };
}

export default function AdminLayout() {
  const { admin, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const loadNotifications = useCallback(async () => {
    try {
      const { data } = await api.get('/admin/notifications');
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch {
      // Quietly ignore if polling fails transiently
    }
  }, []);

  useEffect(() => {
    loadNotifications();
    const timer = setInterval(loadNotifications, 20000);
    return () => clearInterval(timer);
  }, [loadNotifications]);

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login', { replace: true });
  };

  const handleMarkAllRead = async () => {
    await api.patch('/admin/notifications/read-all').catch(() => {});
    setUnreadCount(0);
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  const handleNotificationClick = async (n) => {
    if (!n.isRead) {
      await api.patch(`/admin/notifications/${n._id}/read`).catch(() => {});
      setUnreadCount((c) => Math.max(0, c - 1));
      setNotifications((prev) => prev.map((x) => (x._id === n._id ? { ...x, isRead: true } : x)));
    }
    setNotifOpen(false);
    navigate(n.link || '/admin/notifications');
  };

  const crumb = getBreadcrumbTitle(location.pathname);

  return (
    <div className="min-h-screen flex bg-admin-bg text-admin-text">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-64 bg-admin-sidebar border-r border-admin-border flex flex-col transition-transform duration-200 no-print ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-admin-border shrink-0">
          <Link to="/admin/dashboard" className="flex items-center gap-2">
            <BrandLogo variant="dark" compact />
            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-admin-primary/20 text-blue-300 border border-admin-primary/30">
              Admin
            </span>
          </Link>
          <button
            type="button"
            className="lg:hidden p-1 text-admin-muted hover:text-white"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Administrator navigation">
          {SIDEBAR_GROUPS.map((group) => (
            <div key={group.label}>
              <p className="px-2.5 mb-1.5 text-[10px] font-bold tracking-wider text-slate-500">
                {group.label}
              </p>
              <ul className="space-y-0.5">
                {group.items.map((item) => (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      end={item.end}
                      onClick={() => setSidebarOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] font-medium transition ${
                          isActive
                            ? 'bg-admin-primary/20 text-white border border-admin-primary/40'
                            : 'text-slate-300 hover:bg-slate-800/80 hover:text-white border border-transparent'
                        }`
                      }
                    >
                      <item.icon className="w-4 h-4 shrink-0 text-slate-400" />
                      <span className="truncate">{item.label}</span>
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <div className="pt-2 border-t border-admin-border space-y-0.5">
            <Link
              to="/"
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] font-medium text-teal-300 hover:bg-slate-800/80 transition"
            >
              <ExternalLink className="w-4 h-4" />
              View Store
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] font-medium text-rose-300 hover:bg-rose-950/50 transition"
            >
              <LogOut className="w-4 h-4" />
              Logout
            </button>
          </div>
        </nav>
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-admin-sidebar/95 backdrop-blur border-b border-admin-border px-4 lg:px-6 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-1.5 rounded-lg text-slate-300 hover:bg-slate-800"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1 text-[11px] text-admin-muted">
                <span>{crumb.group}</span>
                <ChevronRight className="w-3 h-3" />
                <span className="text-slate-300 truncate">{crumb.title}</span>
              </div>
              <h1 className="text-base font-bold text-white truncate">{crumb.title}</h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Notifications dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                className="relative p-2 rounded-lg bg-admin-card border border-admin-border text-slate-200 hover:text-white transition"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span
                    data-testid="admin-notif-badge"
                    className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-amber-500 text-slate-950 text-[10px] font-bold flex items-center justify-center"
                  >
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-admin-card border border-admin-border rounded-xl shadow-2xl overflow-hidden z-50">
                  <div className="px-4 py-3 border-b border-admin-border flex items-center justify-between">
                    <span className="text-sm font-semibold text-white">Notifications</span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={handleMarkAllRead}
                        className="text-xs text-admin-primary hover:underline"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-admin-border/70">
                    {notifications.length === 0 ? (
                      <p className="p-4 text-xs text-admin-muted text-center">No notifications yet.</p>
                    ) : (
                      notifications.slice(0, 8).map((n) => (
                        <button
                          key={n._id}
                          type="button"
                          onClick={() => handleNotificationClick(n)}
                          className={`w-full text-left px-4 py-3 hover:bg-slate-800/60 transition ${
                            n.isRead ? 'opacity-70' : 'bg-admin-primary/10'
                          }`}
                        >
                          <p className="text-xs font-semibold text-white">{n.title}</p>
                          <p className="text-[11px] text-admin-muted mt-0.5 line-clamp-2">{n.message}</p>
                          <p className="text-[10px] text-slate-500 mt-1">{formatDateTime(n.createdAt)}</p>
                        </button>
                      ))
                    )}
                  </div>
                  <Link
                    to="/admin/notifications"
                    onClick={() => setNotifOpen(false)}
                    className="block text-center py-2.5 text-xs font-semibold text-admin-primary border-t border-admin-border hover:bg-slate-800/50"
                  >
                    View all notifications
                  </Link>
                </div>
              )}
            </div>

            <div className="hidden sm:flex items-center gap-2.5 pl-3 border-l border-admin-border">
              <div className="w-8 h-8 rounded-full bg-admin-primary/25 border border-admin-primary/50 text-blue-200 flex items-center justify-center text-xs font-bold uppercase">
                {(admin?.username || 'A')[0]}
              </div>
              <div className="leading-tight">
                <p className="text-xs font-semibold text-white">{admin?.fullName || 'Administrator'}</p>
                <p className="text-[10px] text-admin-muted">@{admin?.username}</p>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6 min-w-0">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
