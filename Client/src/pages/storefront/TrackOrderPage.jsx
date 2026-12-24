import React, { useState, useEffect } from 'react';
import { PackageSearch, Shield, CheckCircle2, Truck } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, extractErrorMessage } from '../../services/api.js';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import { formatRupiah, formatDateTime, orderStatusTone, paymentMethodLabel } from '../../utils/format.js';

export default function TrackOrderPage() {
  const [orderNumber, setOrderNumber] = useState('');
  const [accessToken, setAccessToken] = useState('');
  const [loading, setLoading] = useState(false);
  const [order, setOrder] = useState(null);

  useEffect(() => {
    document.title = 'Track Order — ShopEZ: One-Stop Shop for Online Purchases';
  }, []);

  const handleTrack = async (e) => {
    e.preventDefault();
    setLoading(true);
    setOrder(null);
    try {
      const { data } = await api.post('/orders/track', {
        orderNumber: orderNumber.trim(),
        accessToken: accessToken.trim(),
      });
      setOrder(data.order);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not find an order matching those credentials.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-card">
        <div className="flex items-center gap-3 mb-2">
          <PackageSearch className="w-7 h-7 text-store-primary" />
          <h1 className="text-2xl font-extrabold text-store-text">Track Your Order</h1>
        </div>
        <p className="text-sm text-store-muted mb-6 flex items-center gap-1.5">
          <Shield className="w-4 h-4 text-emerald-600 shrink-0" />
          For customer privacy, both your Order Number and private Access Token are required.
        </p>

        <form onSubmit={handleTrack} className="grid sm:grid-cols-12 gap-3">
          <input
            required
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            placeholder="Order Number (e.g., SEZ-20261224-000001)"
            className="sm:col-span-5 rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-store-primary focus:outline-none"
          />
          <input
            required
            value={accessToken}
            onChange={(e) => setAccessToken(e.target.value)}
            placeholder="Private Order Access Token"
            className="sm:col-span-5 rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-store-primary focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="sm:col-span-2 rounded-lg bg-store-primary text-white text-sm font-bold py-2.5 hover:bg-indigo-700 disabled:opacity-50"
          >
            {loading ? 'Checking...' : 'Track'}
          </button>
        </form>
      </div>

      {order && (
        <div className="mt-6 bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-card space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
            <div>
              <h2 className="text-lg font-extrabold text-store-text">{order.orderNumber}</h2>
              <p className="text-xs text-store-muted">Ordered {formatDateTime(order.createdAt)}</p>
            </div>
            <StatusBadge label={order.orderStatus} tone={orderStatusTone(order.orderStatus)} />
          </div>

          <div className="grid sm:grid-cols-3 gap-4 text-sm">
            <div>
              <p className="text-xs font-bold uppercase text-store-muted">Recipient</p>
              <p className="font-semibold mt-0.5">{order.shippingAddress?.recipientName}</p>
              <p className="text-xs text-store-muted">{order.shippingAddress?.city}, {order.shippingAddress?.province}</p>
            </div>
            <div>
              <p className="text-xs font-bold uppercase text-store-muted">Payment</p>
              <p className="font-semibold mt-0.5">{paymentMethodLabel(order.paymentMethod)}</p>
              <p className="text-xs text-store-muted capitalize">{order.paymentStatus}</p>
            </div>
            <div>
              <p className="text-xs font-bold uppercase text-store-muted">Total Amount</p>
              <p className="font-extrabold text-store-primary mt-0.5">{formatRupiah(order.grandTotal)}</p>
              {order.trackingNumber && (
                <p className="text-xs text-slate-700 inline-flex items-center gap-1 mt-1">
                  <Truck className="w-3.5 h-3.5" /> {order.courierName} {order.trackingNumber}
                </p>
              )}
            </div>
          </div>

          {/* Order Timeline */}
          <div>
            <h3 className="text-sm font-bold text-store-text mb-3">Order Timeline</h3>
            <ol className="relative border-l-2 border-indigo-200 ml-2.5 space-y-4">
              {[...(order.statusHistory || [])].reverse().map((h, idx) => (
                <li key={idx} className="ml-5 relative">
                  <span className="absolute -left-[29px] top-0.5 w-4 h-4 rounded-full bg-store-primary text-white flex items-center justify-center">
                    <CheckCircle2 className="w-3 h-3" />
                  </span>
                  <p className="text-sm font-bold text-store-text">{h.status}</p>
                  <p className="text-xs text-store-muted">{h.note}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">{formatDateTime(h.timestamp)}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}
    </div>
  );
}
