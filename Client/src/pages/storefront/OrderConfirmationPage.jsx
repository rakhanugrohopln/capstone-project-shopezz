import React, { useEffect, useState } from 'react';
import { useParams, useLocation, Link } from 'react-router-dom';
import { CheckCircle2, Printer, Download, Copy, Mail, PackageSearch } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../services/api.js';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import {
  formatRupiah,
  formatDateTime,
  paymentMethodLabel,
  paymentStatusLabel,
  orderStatusTone,
} from '../../utils/format.js';

export function buildInvoiceText(order) {
  const lines = [
    'ShopEZ: One-Stop Shop for Online Purchases',
    'OFFICIAL ORDER INVOICE',
    '------------------------------------------------------------',
    `Order Number: ${order.orderNumber}`,
    `Order Date: ${formatDateTime(order.createdAt)}`,
    `Order Status: ${order.orderStatus}`,
    `Payment Method: ${paymentMethodLabel(order.paymentMethod)}`,
    `Payment Status: ${paymentStatusLabel(order.paymentStatus)}`,
    '',
    'Customer:',
    `  ${order.customerSnapshot?.name}`,
    `  ${order.customerSnapshot?.email} | ${order.customerSnapshot?.phone}`,
    '',
    'Shipping Address:',
    `  ${order.shippingAddress?.recipientName}`,
    `  ${order.shippingAddress?.street}`,
    `  ${order.shippingAddress?.city}, ${order.shippingAddress?.province} ${order.shippingAddress?.postalCode}`,
    `  ${order.shippingAddress?.country}`,
    '',
    'Items:',
    ...(order.items || []).map(
      (i) => `  - ${i.name} (${i.sku}) x${i.quantity} @ ${formatRupiah(i.unitPrice)} = ${formatRupiah(i.lineTotal)}`
    ),
    '',
    `Subtotal: ${formatRupiah(order.subtotal)}`,
    `Discounts: - ${formatRupiah(order.totalDiscount)}`,
    `Delivery Charges: ${formatRupiah(order.shippingCost)}`,
    `Grand Total: ${formatRupiah(order.grandTotal)}`,
  ];
  return lines.join('\r\n');
}

export default function OrderConfirmationPage() {
  const { orderNumber } = useParams();
  const location = useLocation();
  const [order, setOrder] = useState(location.state?.order || null);
  const [accessToken] = useState(
    location.state?.accessToken || sessionStorage.getItem(`shopez_tok_${orderNumber}`) || ''
  );
  const [loading, setLoading] = useState(!location.state?.order);

  useEffect(() => {
    document.title = `Order ${orderNumber} — ShopEZ: One-Stop Shop for Online Purchases`;
    if (!order) {
      api
        .get(`/orders/mine/${orderNumber}`)
        .then((res) => setOrder(res.data?.order || null))
        .catch(() => setOrder(null))
        .finally(() => setLoading(false));
    }
  }, [orderNumber, order]);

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

  if (loading) {
    return <div className="max-w-3xl mx-auto px-4 py-12"><div className="h-72 rounded-2xl skeleton" /></div>;
  }

  if (!order) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-store-text">Order details unavailable</h1>
        <p className="text-sm text-store-muted mt-2">
          To view an order placed in another session, use Track Order with both your Order Number and Access Token.
        </p>
        <Link to="/track-order" className="mt-5 inline-block px-5 py-2.5 rounded-lg bg-store-primary text-white text-sm font-semibold">
          Go to Track Order
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-card overflow-hidden print-area">
        <div className="bg-emerald-600 text-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-8 h-8 shrink-0 mt-0.5" />
            <div>
              <h1 className="text-2xl font-extrabold">Order Confirmed!</h1>
              <p className="text-sm text-emerald-50 mt-0.5">
                Thank you for shopping at ShopEZ: One-Stop Shop for Online Purchases.
              </p>
            </div>
          </div>
          <div className="flex gap-2 no-print">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-semibold"
            >
              <Printer className="w-4 h-4" /> Print Invoice
            </button>
            <button
              type="button"
              onClick={downloadInvoice}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white text-emerald-700 hover:bg-emerald-50 text-xs font-bold"
            >
              <Download className="w-4 h-4" /> Download Invoice
            </button>
          </div>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          <div className="grid sm:grid-cols-3 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div>
              <p className="text-[11px] font-bold uppercase text-store-muted">Order Number</p>
              <p className="text-sm font-extrabold text-store-text mt-0.5" data-testid="confirmed-order-number">
                {order.orderNumber}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase text-store-muted">Order Date</p>
              <p className="text-sm font-semibold mt-0.5">{formatDateTime(order.createdAt)}</p>
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase text-store-muted">Status</p>
              <div className="mt-1">
                <StatusBadge label={order.orderStatus} tone={orderStatusTone(order.orderStatus)} />
              </div>
            </div>
          </div>

          {accessToken && (
            <div className="p-4 rounded-xl bg-indigo-50 border border-indigo-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-bold text-indigo-900">Private Order Tracking Access Token</p>
                <p className="text-xs text-indigo-800 mt-0.5">
                  Save this token together with your Order Number to track your package securely from any device.
                </p>
                <code
                  data-testid="order-access-token"
                  className="mt-1.5 block text-xs bg-white px-2.5 py-1.5 rounded border border-indigo-200 text-slate-900 break-all"
                >
                  {accessToken}
                </code>
              </div>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(accessToken);
                  toast.success('Access token copied.');
                }}
                className="shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-store-primary text-white text-xs font-semibold"
              >
                <Copy className="w-3.5 h-3.5" /> Copy Token
              </button>
            </div>
          )}

          {/* Email confirmation status honestly reported */}
          <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700">
            <Mail className="w-4 h-4 text-store-primary shrink-0 mt-0.5" />
            <span>
              <strong>Email Notification Status:</strong>{' '}
              {order.emailStatus === 'sent'
                ? `Confirmation email sent to ${order.customerSnapshot?.email}.`
                : `In-app confirmation displayed (${order.emailMessage || 'Email delivery not configured'}).`}
            </span>
          </div>

          <div className="grid sm:grid-cols-2 gap-6 text-sm">
            <div>
              <h2 className="font-bold text-store-text mb-2">Delivery Address</h2>
              <p className="font-semibold">{order.shippingAddress?.recipientName}</p>
              <p className="text-store-muted">{order.shippingAddress?.street}</p>
              <p className="text-store-muted">
                {order.shippingAddress?.city}, {order.shippingAddress?.province} {order.shippingAddress?.postalCode}
              </p>
              <p className="text-store-muted">{order.shippingAddress?.country}</p>
              {order.shippingAddress?.specialRequests && (
                <p className="text-xs text-store-primary mt-1">
                  Special Request: {order.shippingAddress.specialRequests}
                </p>
              )}
            </div>
            <div>
              <h2 className="font-bold text-store-text mb-2">Payment &amp; Shipping</h2>
              <p><strong>Payment:</strong> {paymentMethodLabel(order.paymentMethod)}</p>
              <p><strong>Payment Status:</strong> {paymentStatusLabel(order.paymentStatus)}</p>
              <p className="capitalize"><strong>Shipping:</strong> {order.deliveryMethod} Delivery</p>
              <p><strong>Reference:</strong> {order.paymentReference}</p>
            </div>
          </div>

          <div>
            <h2 className="font-bold text-store-text mb-3">Ordered Items</h2>
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-store-muted">
                  <tr>
                    <th className="text-left px-4 py-2.5">Product</th>
                    <th className="text-center px-3 py-2.5">Qty</th>
                    <th className="text-right px-4 py-2.5">Unit Price</th>
                    <th className="text-right px-4 py-2.5">Line Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(order.items || []).map((it) => (
                    <tr key={it._id || it.sku}>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-store-text">{it.name}</p>
                        <p className="text-xs text-store-muted">
                          SKU: {it.sku}{it.selectedSize ? ` • ${it.selectedSize}` : ''}
                        </p>
                      </td>
                      <td className="text-center px-3 py-3">{it.quantity}</td>
                      <td className="text-right px-4 py-3">{formatRupiah(it.unitPrice)}</td>
                      <td className="text-right px-4 py-3 font-semibold">{formatRupiah(it.lineTotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex justify-end">
            <dl className="w-full max-w-xs space-y-1.5 text-sm">
              <div className="flex justify-between">
                <dt className="text-store-muted">Subtotal</dt>
                <dd>{formatRupiah(order.subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-store-muted">Total Discount</dt>
                <dd className="text-emerald-600">- {formatRupiah(order.totalDiscount)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-store-muted">Delivery Charges</dt>
                <dd>{order.shippingCost === 0 ? 'Free' : formatRupiah(order.shippingCost)}</dd>
              </div>
              <div className="pt-2 border-t border-slate-200 flex justify-between text-base font-extrabold">
                <dt>Grand Total</dt>
                <dd className="text-store-primary">{formatRupiah(order.grandTotal)}</dd>
              </div>
            </dl>
          </div>

          <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 no-print">
            <Link to="/my-orders" className="text-sm font-semibold text-store-primary hover:underline">
              View My Orders
            </Link>
            <div className="flex gap-3">
              <Link
                to="/track-order"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 text-sm font-semibold hover:bg-slate-50"
              >
                <PackageSearch className="w-4 h-4" /> Track Order
              </Link>
              <Link
                to="/products"
                className="px-4 py-2 rounded-lg bg-store-primary text-white text-sm font-semibold hover:bg-indigo-700"
              >
                Continue Shopping
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
