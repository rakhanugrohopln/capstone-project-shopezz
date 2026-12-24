import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Search, Download, Eye } from 'lucide-react';
import { api } from '../../services/api.js';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import Pagination from '../../components/common/Pagination.jsx';
import {
  formatRupiah,
  formatDateTime,
  orderStatusTone,
  paymentMethodLabel,
  paymentStatusLabel,
} from '../../utils/format.js';

export default function AdminOrdersPage({ statusFilter = 'all', heading = 'All Orders' }) {
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 1 });
  const [q, setQ] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    api
      .get('/admin/orders', {
        params: {
          q: q || undefined,
          status: statusFilter,
          paymentStatus: paymentStatus !== 'all' ? paymentStatus : undefined,
          startDate: startDate || undefined,
          endDate: endDate || undefined,
          page,
          limit: 15,
        },
      })
      .then((res) => {
        setOrders(res.data?.orders || []);
        setPagination(res.data?.pagination || { page: 1, total: 0, totalPages: 1 });
      })
      .catch(() => setOrders([]))
      .finally(() => setLoading(false));
  }, [q, statusFilter, paymentStatus, startDate, endDate, page]);

  useEffect(() => {
    document.title = `${heading} — ShopEZ Administrator`;
    setPage(1);
  }, [statusFilter, heading]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white">{heading} ({pagination.total})</h2>
          <p className="text-xs text-admin-muted">Track, verify payments, update shipping status, and manage cancellations.</p>
        </div>
        <a
          href={`/api/admin/orders/export/csv?status=${encodeURIComponent(statusFilter)}`}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-admin-border bg-admin-card text-xs font-semibold text-slate-200 hover:bg-slate-800"
        >
          <Download className="w-4 h-4" /> Export CSV
        </a>
      </div>

      {/* Filters */}
      <div className="bg-admin-card border border-admin-border rounded-xl p-4 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={q}
            onChange={(e) => { setQ(e.target.value); setPage(1); }}
            placeholder="Search order number, customer name, email..."
            className="w-full rounded-lg bg-admin-secondary border border-admin-border pl-9 pr-3 py-2 text-xs text-white"
          />
        </div>
        <select
          value={paymentStatus}
          onChange={(e) => { setPaymentStatus(e.target.value); setPage(1); }}
          className="rounded-lg bg-admin-secondary border border-admin-border px-3 py-2 text-xs text-white"
        >
          <option value="all">All Payment Statuses</option>
          <option value="pending">Pending</option>
          <option value="paid">Paid</option>
          <option value="failed">Failed</option>
          <option value="refunded">Refunded</option>
        </select>
        <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="rounded-lg bg-admin-secondary border border-admin-border px-2.5 py-1.5 text-xs text-white" />
        <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="rounded-lg bg-admin-secondary border border-admin-border px-2.5 py-1.5 text-xs text-white" />
      </div>

      <div className="bg-admin-card border border-admin-border rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] text-xs">
            <thead className="bg-admin-secondary text-admin-muted uppercase border-b border-admin-border">
              <tr>
                <th className="text-left px-4 py-3">Order Number</th>
                <th className="text-left px-3 py-3">Date</th>
                <th className="text-left px-3 py-3">Customer</th>
                <th className="text-center px-3 py-3">Items</th>
                <th className="text-right px-3 py-3">Amount</th>
                <th className="text-left px-3 py-3">Payment Method</th>
                <th className="text-center px-3 py-3">Payment</th>
                <th className="text-center px-3 py-3">Status</th>
                <th className="text-right px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-admin-border/60">
              {loading ? (
                <tr><td colSpan={9} className="py-12 text-center text-admin-muted">Loading orders...</td></tr>
              ) : orders.length === 0 ? (
                <tr><td colSpan={9} className="py-12 text-center text-admin-muted">No orders found for this view.</td></tr>
              ) : (
                orders.map((o) => (
                  <tr key={o._id} className="hover:bg-slate-800/40">
                    <td className="px-4 py-3 font-semibold text-blue-300">
                      <Link to={`/admin/orders/${o._id}`} className="hover:underline">{o.orderNumber}</Link>
                    </td>
                    <td className="px-3 py-3 text-slate-400 whitespace-nowrap">{formatDateTime(o.createdAt)}</td>
                    <td className="px-3 py-3 text-white">
                      <p className="font-medium">{o.customerSnapshot?.name}</p>
                      <p className="text-[10px] text-admin-muted">{o.customerSnapshot?.email}</p>
                    </td>
                    <td className="px-3 py-3 text-center text-slate-300">
                      {(o.items || []).reduce((a, i) => a + i.quantity, 0)}
                    </td>
                    <td className="px-3 py-3 text-right font-bold text-white">{formatRupiah(o.grandTotal)}</td>
                    <td className="px-3 py-3 text-slate-300">{paymentMethodLabel(o.paymentMethod)}</td>
                    <td className="px-3 py-3 text-center">
                      <StatusBadge
                        label={paymentStatusLabel(o.paymentStatus)}
                        tone={o.paymentStatus === 'paid' ? 'green' : o.paymentStatus === 'refunded' ? 'red' : 'amber'}
                        dark
                      />
                    </td>
                    <td className="px-3 py-3 text-center">
                      <StatusBadge label={o.orderStatus} tone={orderStatusTone(o.orderStatus)} dark />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        to={`/admin/orders/${o._id}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-admin-primary text-slate-200 hover:text-white font-semibold"
                      >
                        <Eye className="w-3.5 h-3.5" /> View
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Pagination page={pagination.page} totalPages={pagination.totalPages} onPageChange={setPage} dark />
    </div>
  );
}
