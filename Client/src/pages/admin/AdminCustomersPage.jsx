import React, { useState, useEffect, useCallback } from 'react';
import { Search, Download, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api.js';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import Pagination from '../../components/common/Pagination.jsx';
import { formatRupiah, formatDate, orderStatusTone } from '../../utils/format.js';

export default function AdminCustomersPage({ activityMode = false }) {
  const [customers, setCustomers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 1 });
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [detail, setDetail] = useState(null);

  const load = useCallback(() => {
    api
      .get('/admin/customers', { params: { q: q || undefined, page, limit: 15 } })
      .then((res) => {
        setCustomers(res.data?.customers || []);
        setPagination(res.data?.pagination || { page: 1, total: 0, totalPages: 1 });
      })
      .catch(() => setCustomers([]));
  }, [q, page]);

  useEffect(() => {
    document.title = `${activityMode ? 'Customer Activity' : 'Customers'} — ShopEZ Administrator`;
    load();
  }, [activityMode, load]);

  const openDetail = async (id) => {
    const { data } = await api.get(`/admin/customers/${id}`);
    setDetail(data);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white">
            {activityMode ? 'Customer Purchase Activity' : `Customers (${pagination.total})`}
          </h2>
          <p className="text-xs text-admin-muted">Records created from guest checkout submissions (deduplicated by email).</p>
        </div>
        <a
          href="/api/admin/reports/customers/export?format=csv"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-admin-border bg-admin-card text-xs font-semibold text-slate-200"
        >
          <Download className="w-4 h-4" /> Export CSV
        </a>
      </div>

      <div className="bg-admin-card border border-admin-border rounded-xl p-4">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={q}
            onChange={(e) => { setQ(e.target.value); setPage(1); }}
            placeholder="Search name, email, phone, city..."
            className="w-full rounded-lg bg-admin-secondary border border-admin-border pl-9 pr-3 py-2 text-xs text-white"
          />
        </div>
      </div>

      <div className="bg-admin-card border border-admin-border rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-xs">
            <thead className="bg-admin-secondary text-admin-muted uppercase border-b border-admin-border">
              <tr>
                <th className="text-left px-4 py-3">Customer</th>
                <th className="text-left px-3 py-3">Email</th>
                <th className="text-left px-3 py-3">Phone</th>
                <th className="text-left px-3 py-3">City</th>
                <th className="text-center px-3 py-3">Orders</th>
                <th className="text-right px-3 py-3">Total Spending</th>
                <th className="text-left px-3 py-3">Last Purchase</th>
                <th className="text-right px-4 py-3">History</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-admin-border/60">
              {customers.length === 0 ? (
                <tr><td colSpan={8} className="py-12 text-center text-admin-muted">No guest customers recorded yet.</td></tr>
              ) : (
                customers.map((c) => (
                  <tr key={c._id} className="hover:bg-slate-800/40">
                    <td className="px-4 py-3 font-semibold text-white">{c.name}</td>
                    <td className="px-3 py-3 text-slate-300">{c.email}</td>
                    <td className="px-3 py-3 text-slate-300">{c.phone}</td>
                    <td className="px-3 py-3 text-slate-300">{c.city}</td>
                    <td className="px-3 py-3 text-center text-white font-bold">{c.totalOrders}</td>
                    <td className="px-3 py-3 text-right font-bold text-emerald-300">{formatRupiah(c.totalSpending)}</td>
                    <td className="px-3 py-3 text-slate-400">{formatDate(c.lastPurchaseAt)}</td>
                    <td className="px-4 py-3 text-right">
                      <button type="button" onClick={() => openDetail(c._id)} className="px-2.5 py-1 rounded bg-slate-800 hover:bg-admin-primary text-xs text-slate-200">
                        View Orders
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Pagination page={pagination.page} totalPages={pagination.totalPages} onPageChange={setPage} dark />

      {detail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-2xl bg-admin-card border border-admin-border rounded-2xl p-6 max-h-[85vh] overflow-y-auto space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-bold text-white">{detail.customer.name}</h3>
                <p className="text-xs text-admin-muted">{detail.customer.email} &bull; {detail.customer.phone}</p>
              </div>
              <button type="button" onClick={() => setDetail(null)} className="p-1 text-slate-400 hover:text-white"><X className="w-5 h-5" /></button>
            </div>
            <div className="divide-y divide-admin-border/60">
              {(detail.orders || []).map((o) => (
                <div key={o._id} className="py-3 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <Link to={`/admin/orders/${o._id}`} onClick={() => setDetail(null)} className="font-bold text-blue-300 hover:underline">
                      {o.orderNumber}
                    </Link>
                    <p className="text-admin-muted">{formatDate(o.createdAt)}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <StatusBadge label={o.orderStatus} tone={orderStatusTone(o.orderStatus)} dark />
                    <span className="font-bold text-white">{formatRupiah(o.grandTotal)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
