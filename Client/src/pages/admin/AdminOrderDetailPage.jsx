import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Printer, Download } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, extractErrorMessage } from '../../services/api.js';
import SafeImage from '../../components/common/SafeImage.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import { buildInvoiceText } from '../storefront/OrderConfirmationPage.jsx';
import {
  formatRupiah,
  formatDateTime,
  orderStatusTone,
  paymentMethodLabel,
  paymentStatusLabel,
} from '../../utils/format.js';

export default function AdminOrderDetailPage() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [allowedNext, setAllowedNext] = useState([]);
  const [loading, setLoading] = useState(true);
  const [nextStatus, setNextStatus] = useState('');
  const [note, setNote] = useState('');
  const [courierName, setCourierName] = useState('');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('pending');
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    api
      .get(`/admin/orders/${id}`)
      .then((res) => {
        const o = res.data.order;
        setOrder(o);
        const nxt = res.data.allowedNextStatuses || [];
        setAllowedNext(nxt);
        setNextStatus(nxt[0] || '');
        setCourierName(o.courierName || '');
        setTrackingNumber(o.trackingNumber || '');
        setPaymentStatus(o.paymentStatus || 'pending');
        document.title = `Order ${o.orderNumber} — ShopEZ Administrator`;
      })
      .catch(() => setOrder(null))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleUpdateStatus = async (e) => {
    e.preventDefault();
    if (!nextStatus) return;
    setBusy(true);
    try {
      await api.patch(`/admin/orders/${id}/status`, {
        status: nextStatus,
        note: note || `Order moved to ${nextStatus}.`,
        courierName,
        trackingNumber,
      });
      toast.success(`Order status updated to ${nextStatus}.`);
      setNote('');
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleUpdatePayment = async () => {
    setBusy(true);
    try {
      await api.patch(`/admin/orders/${id}/payment`, {
        paymentStatus,
        note: `Updated via admin order detail view.`,
      });
      toast.success(`Payment marked ${paymentStatus}.`);
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const downloadInvoice = () => {
    if (!order) return;
    const blob = new Blob([buildInvoiceText(order)], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ShopEZ-Invoice-${order.orderNumber}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) return <p className="text-sm text-admin-muted py-12 text-center">Loading order details...</p>;
  if (!order) return <p className="text-sm text-rose-300 py-12 text-center">Order not found.</p>;

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div>
          <Link to="/admin/orders" className="inline-flex items-center gap-1 text-xs text-admin-muted hover:text-white mb-1">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Orders
          </Link>
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-bold text-white">{order.orderNumber}</h2>
            <StatusBadge label={order.orderStatus} tone={orderStatusTone(order.orderStatus)} dark />
            <StatusBadge
              label={`Payment: ${paymentStatusLabel(order.paymentStatus)}`}
              tone={order.paymentStatus === 'paid' ? 'green' : order.paymentStatus === 'refunded' ? 'red' : 'amber'}
              dark
            />
          </div>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-admin-border bg-admin-card text-xs font-semibold text-slate-200">
            <Printer className="w-4 h-4" /> Print Invoice
          </button>
          <button type="button" onClick={downloadInvoice} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-admin-primary text-xs font-bold text-white">
            <Download className="w-4 h-4" /> Download Invoice
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-5 print-area">
        <div className="lg:col-span-8 space-y-5">
          {/* Customer & Shipping */}
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="bg-admin-card border border-admin-border rounded-xl p-5 text-xs space-y-1">
              <h3 className="text-sm font-bold text-white mb-2">Customer Information</h3>
              <p className="text-white font-semibold">{order.customerSnapshot?.name}</p>
              <p className="text-slate-300">{order.customerSnapshot?.email}</p>
              <p className="text-slate-300">{order.customerSnapshot?.phone}</p>
              <p className="text-admin-muted pt-1">Placed: {formatDateTime(order.createdAt)}</p>
            </div>
            <div className="bg-admin-card border border-admin-border rounded-xl p-5 text-xs space-y-1">
              <h3 className="text-sm font-bold text-white mb-2">Shipping Address</h3>
              <p className="text-white font-semibold">{order.shippingAddress?.recipientName}</p>
              <p className="text-slate-300">{order.shippingAddress?.street}</p>
              <p className="text-slate-300">
                {order.shippingAddress?.city}, {order.shippingAddress?.province} {order.shippingAddress?.postalCode}
              </p>
              <p className="text-slate-300">{order.shippingAddress?.country}</p>
              {order.shippingAddress?.specialRequests && (
                <p className="text-amber-300 pt-1">Request: {order.shippingAddress.specialRequests}</p>
              )}
            </div>
          </div>

          {/* Items */}
          <div className="bg-admin-card border border-admin-border rounded-xl p-5">
            <h3 className="text-sm font-bold text-white mb-3">Ordered Items</h3>
            <div className="divide-y divide-admin-border/60">
              {(order.items || []).map((it) => (
                <div key={it._id || it.sku} className="py-3 flex items-center gap-3 text-xs">
                  <SafeImage src={it.image} alt={it.name} className="w-12 h-12 rounded-lg object-cover bg-slate-800" />
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-white">{it.name}</p>
                    <p className="text-admin-muted">
                      SKU: {it.sku}{it.selectedSize ? ` • ${it.selectedSize}` : ''}{it.selectedColor ? ` • ${it.selectedColor}` : ''}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-slate-300">{it.quantity} &times; {formatRupiah(it.unitPrice)}</p>
                    <p className="font-bold text-white">{formatRupiah(it.lineTotal)}</p>
                  </div>
                </div>
              ))}
            </div>
            <dl className="mt-4 pt-4 border-t border-admin-border space-y-1.5 text-xs max-w-xs ml-auto">
              <div className="flex justify-between"><dt className="text-admin-muted">Subtotal</dt><dd>{formatRupiah(order.subtotal)}</dd></div>
              <div className="flex justify-between"><dt className="text-admin-muted">Total Discount</dt><dd className="text-emerald-400">- {formatRupiah(order.totalDiscount)}</dd></div>
              <div className="flex justify-between"><dt className="text-admin-muted">Delivery ({order.deliveryMethod})</dt><dd>{formatRupiah(order.shippingCost)}</dd></div>
              <div className="flex justify-between pt-2 border-t border-admin-border text-sm font-extrabold text-white">
                <dt>Grand Total</dt><dd className="text-admin-accent">{formatRupiah(order.grandTotal)}</dd>
              </div>
            </dl>
          </div>

          {/* Timeline */}
          <div className="bg-admin-card border border-admin-border rounded-xl p-5">
            <h3 className="text-sm font-bold text-white mb-3">Status History Timeline</h3>
            <ol className="space-y-3 border-l-2 border-admin-primary/50 pl-4 text-xs">
              {[...(order.statusHistory || [])].reverse().map((h, i) => (
                <li key={i}>
                  <p className="font-bold text-white">{h.status}</p>
                  <p className="text-slate-300">{h.note}</p>
                  <p className="text-[10px] text-admin-muted">{h.changedBy} &bull; {formatDateTime(h.timestamp)}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>

        {/* Actions Column */}
        <div className="lg:col-span-4 space-y-5 no-print">
          {/* Status Transition */}
          <form onSubmit={handleUpdateStatus} className="bg-admin-card border border-admin-border rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-white">Update Order Status</h3>
            {allowedNext.length === 0 ? (
              <p className="text-xs text-admin-muted">
                Order is in terminal status <strong>{order.orderStatus}</strong>. No further transitions are permitted.
              </p>
            ) : (
              <>
                <select
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value)}
                  className="w-full rounded-lg bg-admin-secondary border border-admin-border px-3 py-2 text-xs text-white"
                >
                  {allowedNext.map((st) => <option key={st} value={st}>{st}</option>)}
                </select>
                <input
                  value={courierName}
                  onChange={(e) => setCourierName(e.target.value)}
                  placeholder="Courier name (e.g., JNE Express)"
                  className="w-full rounded-lg bg-admin-secondary border border-admin-border px-3 py-2 text-xs text-white"
                />
                <input
                  value={trackingNumber}
                  onChange={(e) => setTrackingNumber(e.target.value)}
                  placeholder="Tracking number"
                  className="w-full rounded-lg bg-admin-secondary border border-admin-border px-3 py-2 text-xs text-white"
                />
                <textarea
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Status note visible in order timeline"
                  className="w-full rounded-lg bg-admin-secondary border border-admin-border px-3 py-2 text-xs text-white"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-2.5 rounded-lg bg-admin-primary hover:bg-blue-600 text-xs font-bold text-white disabled:opacity-50"
                >
                  Update Order Status
                </button>
              </>
            )}
          </form>

          {/* Payment Update */}
          <div className="bg-admin-card border border-admin-border rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-white">Payment Management</h3>
            <p className="text-xs text-admin-muted">
              Method: <strong className="text-slate-200">{paymentMethodLabel(order.paymentMethod)}</strong>
            </p>
            <p className="text-xs text-admin-muted">Reference: {order.paymentReference}</p>
            <select
              value={paymentStatus}
              onChange={(e) => setPaymentStatus(e.target.value)}
              className="w-full rounded-lg bg-admin-secondary border border-admin-border px-3 py-2 text-xs text-white"
            >
              <option value="pending">Pending</option>
              <option value="paid">Paid</option>
              <option value="failed">Failed</option>
              <option value="refunded">Refunded</option>
            </select>
            <button
              type="button"
              disabled={busy}
              onClick={handleUpdatePayment}
              className="w-full py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-xs font-bold text-white"
            >
              Update Payment Status
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
