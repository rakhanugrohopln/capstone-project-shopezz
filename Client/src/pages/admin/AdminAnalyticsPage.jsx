import React, { useState, useEffect } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { api } from '../../services/api.js';
import { formatRupiah } from '../../utils/format.js';

export default function AdminAnalyticsPage() {
  const [sales, setSales] = useState(null);
  const [products, setProducts] = useState(null);
  const [customers, setCustomers] = useState(null);
  const [range, setRange] = useState('thisYear');

  useEffect(() => {
    document.title = 'Sales Analytics — ShopEZ Administrator';
    Promise.all([
      api.get('/admin/analytics/sales', { params: { range } }),
      api.get('/admin/analytics/products'),
      api.get('/admin/analytics/customers'),
    ]).then(([sRes, pRes, cRes]) => {
      setSales(sRes.data);
      setProducts(pRes.data);
      setCustomers(cRes.data);
    });
  }, [range]);

  const k = sales?.kpis || {};
  const charts = sales?.charts || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white">Sales &amp; Business Analytics</h2>
          <p className="text-xs text-admin-muted">Deep MongoDB aggregation insights across revenue, categories, and repeat buyers.</p>
        </div>
        <select
          value={range}
          onChange={(e) => setRange(e.target.value)}
          className="rounded-lg bg-admin-card border border-admin-border px-3 py-2 text-xs text-white"
        >
          <option value="last7">Last 7 Days</option>
          <option value="last30">Last 30 Days</option>
          <option value="thisMonth">This Month</option>
          <option value="thisYear">This Year</option>
          <option value="all">All Time</option>
        </select>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-admin-card border border-admin-border rounded-xl p-4">
          <p className="text-[11px] uppercase text-admin-muted font-semibold">Recognized Revenue</p>
          <p className="mt-1 text-2xl font-extrabold text-emerald-400">{formatRupiah(k.totalRevenue)}</p>
        </div>
        <div className="bg-admin-card border border-admin-border rounded-xl p-4">
          <p className="text-[11px] uppercase text-admin-muted font-semibold">Average Order Value</p>
          <p className="mt-1 text-2xl font-extrabold text-white">{formatRupiah(k.averageOrderValue)}</p>
        </div>
        <div className="bg-admin-card border border-admin-border rounded-xl p-4">
          <p className="text-[11px] uppercase text-admin-muted font-semibold">Repeat Customers</p>
          <p className="mt-1 text-2xl font-extrabold text-teal-400">{customers?.summary?.repeatCustomers || 0}</p>
        </div>
        <div className="bg-admin-card border border-admin-border rounded-xl p-4">
          <p className="text-[11px] uppercase text-admin-muted font-semibold">Lifetime Customer Spend</p>
          <p className="mt-1 text-2xl font-extrabold text-blue-400">{formatRupiah(customers?.summary?.totalLifetimeSpending)}</p>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        <div className="bg-admin-card border border-admin-border rounded-xl p-5">
          <h3 className="text-sm font-bold text-white mb-4">Monthly Revenue Trend</h3>
          {charts.monthlyRevenueTrend?.length ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={charts.monthlyRevenueTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis dataKey="month" stroke="#94A3B8" fontSize={11} />
                  <YAxis stroke="#94A3B8" fontSize={11} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
                  <Tooltip
                    contentStyle={{ background: '#111827', border: '1px solid #334155', color: '#F8FAFC', fontSize: 12 }}
                    formatter={(v) => formatRupiah(v)}
                  />
                  <Line type="monotone" dataKey="revenue" stroke="#4F80E1" strokeWidth={3} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="h-64 flex items-center justify-center text-xs text-admin-muted bg-admin-secondary/60 rounded-lg">
              No monthly revenue data recorded yet.
            </p>
          )}
        </div>

        <div className="bg-admin-card border border-admin-border rounded-xl p-5">
          <h3 className="text-sm font-bold text-white mb-4">Catalog Valuation by Category</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={(products?.byCategory || []).slice(0, 8)}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="_id" stroke="#94A3B8" fontSize={10} interval={0} angle={-15} textAnchor="end" height={50} />
                <YAxis stroke="#94A3B8" fontSize={11} tickFormatter={(v) => `${Math.round(v / 1000000)}M`} />
                <Tooltip
                  contentStyle={{ background: '#111827', border: '1px solid #334155', color: '#F8FAFC', fontSize: 12 }}
                  formatter={(v) => formatRupiah(v)}
                />
                <Bar dataKey="inventoryValue" fill="#14B8A6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="bg-admin-card border border-admin-border rounded-xl p-5">
        <h3 className="text-sm font-bold text-white mb-3">Customer Purchase Activity by City</h3>
        {customers?.byCity?.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="text-admin-muted border-b border-admin-border">
                <tr>
                  <th className="text-left py-2">City</th>
                  <th className="text-center py-2">Customers</th>
                  <th className="text-right py-2">Total Spending</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-admin-border/50">
                {customers.byCity.map((c) => (
                  <tr key={c._id}>
                    <td className="py-2 text-white font-medium">{c._id || 'Unspecified'}</td>
                    <td className="py-2 text-center text-slate-300">{c.count}</td>
                    <td className="py-2 text-right font-semibold text-emerald-300">{formatRupiah(c.spending)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-xs text-admin-muted py-6 text-center">No customer city data recorded yet.</p>
        )}
      </div>
    </div>
  );
}
