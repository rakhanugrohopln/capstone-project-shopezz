import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  DollarSign,
  ShoppingBag,
  Package,
  Users,
  Clock,
  CheckCircle2,
  AlertTriangle,
  PackageX,
  TrendingUp,
  Boxes,
  PlusSquare,
  Percent,
  Image,
  FileBarChart2,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { api } from '../../services/api.js';
import { formatRupiah, formatDateTime, orderStatusTone } from '../../utils/format.js';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import SafeImage from '../../components/common/SafeImage.jsx';

const DATE_RANGES = [
  ['today', 'Today'],
  ['yesterday', 'Yesterday'],
  ['last7', 'Last 7 Days'],
  ['last30', 'Last 30 Days'],
  ['thisMonth', 'This Month'],
  ['lastMonth', 'Last Month'],
  ['thisYear', 'This Year'],
  ['custom', 'Custom Range'],
];

const CHART_COLORS = ['#4F80E1', '#14B8A6', '#F59E0B', '#6366F1', '#EC4899', '#10B981', '#EF4444'];

function KpiCard({ title, value, sub, icon: Icon, accent = 'text-blue-400 bg-blue-500/15' }) {
  return (
    <div className="bg-admin-card border border-admin-border rounded-xl p-4 flex items-start justify-between gap-2.5 min-w-0">
      <div className="min-w-0">
        <p className="text-[10.5px] font-semibold uppercase tracking-wide text-admin-muted leading-tight">{title}</p>
        <p className="mt-1.5 text-lg font-extrabold text-white leading-tight break-words">{value}</p>
        {sub && <p className="mt-1 text-[11px] text-slate-400 truncate">{sub}</p>}
      </div>
      <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${accent}`}>
        <Icon className="w-4 h-4" />
      </div>
    </div>
  );
}

export default function AdminDashboardPage() {
  const [range, setRange] = useState('last30');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    const params = { range };
    if (range === 'custom' && customStart && customEnd) {
      params.startDate = customStart;
      params.endDate = customEnd;
    }
    api
      .get('/admin/dashboard', { params })
      .then((res) => setData(res.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [range, customStart, customEnd]);

  useEffect(() => {
    document.title = 'Dashboard — ShopEZ Administrator';
    if (range !== 'custom' || (customStart && customEnd)) {
      load();
    }
  }, [range, customStart, customEnd, load]);

  const k = data?.kpis || {};
  const charts = data?.charts || {};

  return (
    <div className="space-y-6">
      {/* Header & Date Filter Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white">Store Overview</h2>
          <p className="text-xs text-admin-muted mt-0.5">
            Live MongoDB aggregations &bull; Reporting timezone: Asia/Jakarta &bull; Period: {data?.period?.label || 'Last 30 Days'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={range}
            onChange={(e) => setRange(e.target.value)}
            aria-label="Reporting period"
            className="rounded-lg bg-admin-card border border-admin-border px-3 py-2 text-xs text-white focus:outline-none focus:ring-2 focus:ring-admin-primary"
          >
            {DATE_RANGES.map(([val, lbl]) => (
              <option key={val} value={val}>{lbl}</option>
            ))}
          </select>
          {range === 'custom' && (
            <>
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="rounded-lg bg-admin-card border border-admin-border px-2.5 py-1.5 text-xs text-white"
              />
              <span className="text-xs text-admin-muted">to</span>
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="rounded-lg bg-admin-card border border-admin-border px-2.5 py-1.5 text-xs text-white"
              />
            </>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {[
          { to: '/admin/products/new', label: 'Add Product', icon: PlusSquare },
          { to: '/admin/orders', label: 'View All Orders', icon: ShoppingBag },
          { to: '/admin/inventory', label: 'Manage Inventory', icon: Boxes },
          { to: '/admin/banners', label: 'Update Banner', icon: Image },
          { to: '/admin/promotions', label: 'Create Discount', icon: Percent },
          { to: '/admin/reports/sales', label: 'Export Report', icon: FileBarChart2 },
        ].map((act) => (
          <Link
            key={act.to}
            to={act.to}
            className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-admin-secondary border border-admin-border hover:border-admin-primary text-xs font-semibold text-slate-200 hover:text-white transition"
          >
            <act.icon className="w-4 h-4 text-admin-accent shrink-0" />
            <span className="truncate">{act.label}</span>
          </Link>
        ))}
      </div>

      {/* 10 Required KPI Cards */}
      {loading && !data ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3.5">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="h-24 rounded-xl bg-admin-card animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3.5">
          <KpiCard title="Total Revenue" value={formatRupiah(k.totalRevenue)} sub={`Products: ${formatRupiah(k.productRevenue)}`} icon={DollarSign} accent="text-emerald-400 bg-emerald-500/15" />
          <KpiCard title="Total Orders" value={k.totalOrders || 0} sub={`${k.paidOrdersCount || 0} paid qualifying`} icon={ShoppingBag} />
          <KpiCard title="Total Products" value={k.totalProducts || 0} sub="Active & draft catalog" icon={Package} accent="text-indigo-400 bg-indigo-500/15" />
          <KpiCard title="Total Customers" value={k.totalCustomers || 0} sub="Deduplicated by email" icon={Users} accent="text-teal-400 bg-teal-500/15" />
          <KpiCard title="Pending Orders" value={k.pendingOrders || 0} sub="Awaiting fulfillment" icon={Clock} accent="text-amber-400 bg-amber-500/15" />
          <KpiCard title="Delivered Orders" value={k.deliveredOrders || 0} sub="Completed deliveries" icon={CheckCircle2} accent="text-emerald-400 bg-emerald-500/15" />
          <KpiCard title="Low Stock Products" value={k.lowStockProducts || 0} sub="At or below threshold" icon={AlertTriangle} accent="text-amber-400 bg-amber-500/15" />
          <KpiCard title="Out of Stock" value={k.outOfStockProducts || 0} sub="Require restocking" icon={PackageX} accent="text-rose-400 bg-rose-500/15" />
          <KpiCard title="Average Order Value" value={formatRupiah(k.averageOrderValue)} sub="Per paid order" icon={TrendingUp} accent="text-sky-400 bg-sky-500/15" />
          <KpiCard title="Total Inventory Value" value={formatRupiah(k.totalInventoryValue)} sub={`Cost: ${formatRupiah(k.inventoryCostValue)}`} icon={Boxes} accent="text-teal-400 bg-teal-500/15" />
        </div>
      )}

      {/* Charts Row 1 */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-admin-card border border-admin-border rounded-xl p-5">
          <h3 className="text-sm font-bold text-white mb-4">Daily Sales Trend</h3>
          {charts.dailySalesTrend?.length ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={charts.dailySalesTrend}>
                  <defs>
                    <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4F80E1" stopOpacity={0.45} />
                      <stop offset="95%" stopColor="#4F80E1" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis dataKey="date" stroke="#94A3B8" fontSize={11} />
                  <YAxis stroke="#94A3B8" fontSize={11} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
                  <Tooltip
                    contentStyle={{ background: '#111827', border: '1px solid #334155', color: '#F8FAFC', fontSize: 12 }}
                    formatter={(value, name) => [name === 'revenue' ? formatRupiah(value) : value, name === 'revenue' ? 'Revenue' : 'Orders']}
                  />
                  <Area type="monotone" dataKey="revenue" stroke="#4F80E1" strokeWidth={2} fill="url(#revGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-64 flex items-center justify-center text-xs text-admin-muted bg-admin-secondary/60 rounded-lg">
              No sales recorded during the selected period yet.
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-admin-card border border-admin-border rounded-xl p-5">
          <h3 className="text-sm font-bold text-white mb-4">Inventory Availability</h3>
          <div className="h-64 flex flex-col sm:flex-row items-center">
            <div className="w-full h-52">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={charts.inventoryAvailability || []}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={52}
                    outerRadius={80}
                    paddingAngle={3}
                  >
                    {(charts.inventoryAvailability || []).map((entry, idx) => (
                      <Cell key={idx} fill={entry.color || CHART_COLORS[idx]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ background: '#111827', border: '1px solid #334155', color: '#F8FAFC', fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <ul className="space-y-2 text-xs shrink-0 pr-2">
              {(charts.inventoryAvailability || []).map((item) => (
                <li key={item.name} className="flex items-center gap-2 text-slate-300">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ background: item.color }} />
                  <span>{item.name}:</span>
                  <strong className="text-white">{item.value}</strong>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid lg:grid-cols-2 gap-5">
        <div className="bg-admin-card border border-admin-border rounded-xl p-5">
          <h3 className="text-sm font-bold text-white mb-4">Sales by Product Category</h3>
          {charts.salesByCategory?.length ? (
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.salesByCategory}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis dataKey="category" stroke="#94A3B8" fontSize={10} />
                  <YAxis stroke="#94A3B8" fontSize={11} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
                  <Tooltip
                    contentStyle={{ background: '#111827', border: '1px solid #334155', color: '#F8FAFC', fontSize: 12 }}
                    formatter={(value) => formatRupiah(value)}
                  />
                  <Bar dataKey="revenue" fill="#14B8A6" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-60 flex items-center justify-center text-xs text-admin-muted bg-admin-secondary/60 rounded-lg">
              Category revenue appears here once paid orders are recorded.
            </div>
          )}
        </div>

        <div className="bg-admin-card border border-admin-border rounded-xl p-5">
          <h3 className="text-sm font-bold text-white mb-4">Order Status Distribution</h3>
          {charts.orderStatusDistribution?.length ? (
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.orderStatusDistribution} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis type="number" allowDecimals={false} stroke="#94A3B8" fontSize={11} />
                  <YAxis type="category" dataKey="status" stroke="#94A3B8" fontSize={11} width={110} />
                  <Tooltip contentStyle={{ background: '#111827', border: '1px solid #334155', color: '#F8FAFC', fontSize: 12 }} />
                  <Bar dataKey="count" fill="#F59E0B" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-60 flex items-center justify-center text-xs text-admin-muted bg-admin-secondary/60 rounded-lg">
              No orders in this reporting period yet.
            </div>
          )}
        </div>
      </div>

      {/* Bottom Panels */}
      <div className="grid lg:grid-cols-12 gap-5">
        {/* Recent Orders */}
        <div className="lg:col-span-7 bg-admin-card border border-admin-border rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-white">Recent Orders</h3>
            <Link to="/admin/orders" className="text-xs font-semibold text-admin-primary hover:underline">
              View All
            </Link>
          </div>
          {data?.recentOrders?.length ? (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="text-admin-muted border-b border-admin-border">
                  <tr>
                    <th className="text-left py-2">Order</th>
                    <th className="text-left py-2">Customer</th>
                    <th className="text-right py-2">Total</th>
                    <th className="text-left py-2 pl-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-admin-border/60">
                  {data.recentOrders.map((o) => (
                    <tr key={o._id} className="hover:bg-slate-800/40">
                      <td className="py-2.5 font-semibold text-blue-300">
                        <Link to={`/admin/orders/${o._id}`} className="hover:underline">{o.orderNumber}</Link>
                      </td>
                      <td className="py-2.5 text-slate-200">{o.customerSnapshot?.name}</td>
                      <td className="py-2.5 text-right font-semibold text-white">{formatRupiah(o.grandTotal)}</td>
                      <td className="py-2.5 pl-3">
                        <StatusBadge label={o.orderStatus} tone={orderStatusTone(o.orderStatus)} dark />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-xs text-admin-muted py-8 text-center">No customer orders placed yet.</p>
          )}
        </div>

        {/* Low Stock Alerts */}
        <div className="lg:col-span-5 bg-admin-card border border-admin-border rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-white">Low &amp; Out of Stock Alerts</h3>
            <Link to="/admin/inventory" className="text-xs font-semibold text-admin-primary hover:underline">
              Manage
            </Link>
          </div>
          {data?.lowStockProducts?.length ? (
            <ul className="space-y-2.5">
              {data.lowStockProducts.map((p) => (
                <li key={p._id} className="flex items-center gap-3 p-2 rounded-lg bg-admin-secondary border border-admin-border/60">
                  <SafeImage src={p.mainImg} alt={p.name} className="w-10 h-10 rounded-md object-cover bg-slate-800 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-white truncate">{p.name}</p>
                    <p className="text-[10px] text-admin-muted">{p.sku} &bull; Threshold: {p.lowStockThreshold}</p>
                  </div>
                  <StatusBadge
                    label={p.stock === 0 ? 'Out of Stock' : `${p.stock} left`}
                    tone={p.stock === 0 ? 'red' : 'amber'}
                    dark
                  />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-emerald-300 py-8 text-center">All products are comfortably stocked.</p>
          )}
        </div>
      </div>

      {/* Latest Activity & Top Selling */}
      <div className="grid lg:grid-cols-2 gap-5">
        <div className="bg-admin-card border border-admin-border rounded-xl p-5">
          <h3 className="text-sm font-bold text-white mb-3">Top Selling Products</h3>
          {charts.topSellingProducts?.length ? (
            <ul className="divide-y divide-admin-border/60">
              {charts.topSellingProducts.map((p) => (
                <li key={p._id} className="py-2.5 flex items-center gap-3 text-xs">
                  <SafeImage src={p.image} alt={p.name} className="w-9 h-9 rounded-md object-cover bg-slate-800" />
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-white truncate">{p.name}</p>
                    <p className="text-[10px] text-admin-muted">{p.unitsSold} unit(s) ordered</p>
                  </div>
                  <span className="font-bold text-emerald-300">{formatRupiah(p.revenue)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-admin-muted py-6 text-center">Top sellers will appear once orders are placed.</p>
          )}
        </div>

        <div className="bg-admin-card border border-admin-border rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-white">Latest Activity Logs</h3>
            <Link to="/admin/activity-logs" className="text-xs font-semibold text-admin-primary hover:underline">
              View All
            </Link>
          </div>
          {data?.latestActivity?.length ? (
            <ul className="space-y-2.5 text-xs">
              {data.latestActivity.slice(0, 6).map((a) => (
                <li key={a._id} className="border-l-2 border-admin-primary pl-3 py-0.5">
                  <p className="text-slate-200">{a.summary}</p>
                  <p className="text-[10px] text-admin-muted mt-0.5">
                    {a.actor} &bull; {formatDateTime(a.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-admin-muted py-6 text-center">No activity logged yet.</p>
          )}
        </div>
      </div>
    </div>
  );
}
