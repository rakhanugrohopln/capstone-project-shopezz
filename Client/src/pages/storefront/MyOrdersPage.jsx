import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Package, Star, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, extractErrorMessage } from '../../services/api.js';
import SafeImage from '../../components/common/SafeImage.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import ConfirmModal from '../../components/common/ConfirmModal.jsx';
import { formatRupiah, formatDateTime, orderStatusTone, paymentMethodLabel } from '../../utils/format.js';

export default function MyOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [reviewTarget, setReviewTarget] = useState(null);
  const [reviewForm, setReviewForm] = useState({ rating: 5, title: '', comment: '' });

  const loadOrders = () => {
    setLoading(true);
    api
      .get('/orders/mine')
      .then((res) => setOrders(res.data?.orders || []))
      .catch(() => setOrders([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    document.title = 'My Orders — ShopEZ: One-Stop Shop for Online Purchases';
    loadOrders();
  }, []);

  const handleCancel = async () => {
    if (!cancelTarget) return;
    try {
      await api.patch(`/orders/${cancelTarget._id}/cancel`, { reason: 'Cancelled by guest customer.' });
      toast.success('Order cancelled and inventory restored.');
      setCancelTarget(null);
      loadOrders();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not cancel order.'));
      setCancelTarget(null);
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/reviews', {
        orderNumber: reviewTarget.orderNumber,
        productId: reviewTarget.productId,
        rating: Number(reviewForm.rating),
        title: reviewForm.title,
        comment: reviewForm.comment,
      });
      toast.success('Verified review published!');
      setReviewTarget(null);
      setReviewForm({ rating: 5, title: '', comment: '' });
      loadOrders();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not submit review.'));
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-store-text tracking-tight">My Orders</h1>
          <p className="text-xs sm:text-sm text-store-muted mt-0.5">
            Orders placed during your current guest shopping session.
          </p>
        </div>
        <Link
          to="/track-order"
          className="text-sm font-semibold text-store-primary hover:underline"
        >
          Have an Order Number &amp; Access Token? Track Order &rarr;
        </Link>
      </div>

      {loading ? (
        <div className="space-y-4">
          <div className="h-40 rounded-2xl skeleton" />
          <div className="h-40 rounded-2xl skeleton" />
        </div>
      ) : orders.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-card">
          <Package className="w-12 h-12 mx-auto text-slate-300" />
          <h2 className="mt-4 text-lg font-bold text-store-text">No orders in this session yet</h2>
          <p className="text-sm text-store-muted mt-1">
            When you place an order, it will appear here automatically. You can also track any order with its Order Number and Access Token.
          </p>
          <Link to="/products" className="mt-5 inline-block px-6 py-2.5 rounded-xl bg-store-primary text-white text-sm font-bold">
            Start Shopping
          </Link>
        </div>
      ) : (
        <div className="space-y-5">
          {orders.map((order) => {
            const canCancel = ['Pending', 'Confirmed', 'Processing', 'Packed'].includes(order.orderStatus);
            return (
              <article key={order._id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-card">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                  <div>
                    <p className="text-sm font-extrabold text-store-text">{order.orderNumber}</p>
                    <p className="text-xs text-store-muted">
                      Placed {formatDateTime(order.createdAt)} &bull; {paymentMethodLabel(order.paymentMethod)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge label={order.orderStatus} tone={orderStatusTone(order.orderStatus)} />
                    <span className="text-base font-extrabold text-store-primary">
                      {formatRupiah(order.grandTotal)}
                    </span>
                  </div>
                </div>

                <div className="divide-y divide-slate-100 mt-2">
                  {(order.items || []).map((it) => (
                    <div key={it._id || it.sku} className="py-3 flex flex-wrap items-center gap-3">
                      <SafeImage src={it.image} alt={it.name} className="w-16 h-16 rounded-lg object-cover bg-slate-50 border" />
                      <div className="flex-1 min-w-[160px]">
                        <Link to={`/products/${it.productId}`} className="text-sm font-bold hover:text-store-primary">
                          {it.name}
                        </Link>
                        <p className="text-xs text-store-muted">
                          Qty {it.quantity} &times; {formatRupiah(it.unitPrice)}
                          {it.selectedSize ? ` • ${it.selectedSize}` : ''}
                        </p>
                      </div>
                      {order.orderStatus === 'Delivered' && !it.reviewed && (
                        <button
                          type="button"
                          onClick={() =>
                            setReviewTarget({
                              orderNumber: order.orderNumber,
                              productId: it.productId,
                              productName: it.name,
                            })
                          }
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold hover:bg-amber-100"
                        >
                          <Star className="w-3.5 h-3.5" /> Write Review
                        </button>
                      )}
                      {it.reviewed && (
                        <span className="text-xs font-semibold text-emerald-600">Reviewed</span>
                      )}
                    </div>
                  ))}
                </div>

                <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs text-store-muted">
                    Ship to: {order.shippingAddress?.recipientName}, {order.shippingAddress?.city}
                    {order.trackingNumber && (
                      <span className="ml-2 font-semibold text-slate-700">
                        Tracking: {order.courierName ? `${order.courierName} ` : ''}{order.trackingNumber}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <Link
                      to={`/order-confirmation/${order.orderNumber}`}
                      className="text-xs font-semibold text-store-primary hover:underline"
                    >
                      View Details &amp; Invoice
                    </Link>
                    {canCancel && (
                      <button
                        type="button"
                        onClick={() => setCancelTarget(order)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-rose-200 text-rose-600 text-xs font-semibold hover:bg-rose-50"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Cancel Order
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ConfirmModal
        open={Boolean(cancelTarget)}
        title="Cancel Order?"
        message={`Are you sure you want to cancel order ${cancelTarget?.orderNumber}? Reserved items will be returned to inventory.`}
        confirmText="Yes, Cancel Order"
        danger
        onConfirm={handleCancel}
        onCancel={() => setCancelTarget(null)}
      />

      {reviewTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <form
            onSubmit={handleReviewSubmit}
            className="w-full max-w-md bg-white rounded-2xl p-6 shadow-xl space-y-4"
          >
            <h3 className="text-lg font-bold text-store-text">Review {reviewTarget.productName}</h3>
            <p className="text-xs text-store-muted">Verified Purchase &bull; Order {reviewTarget.orderNumber}</p>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setReviewForm((f) => ({ ...f, rating: st }))}
                >
                  <Star
                    className={`w-6 h-6 ${st <= reviewForm.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`}
                  />
                </button>
              ))}
            </div>
            <input
              required
              minLength={3}
              value={reviewForm.title}
              onChange={(e) => setReviewForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="Review headline"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <textarea
              required
              minLength={10}
              rows={3}
              value={reviewForm.comment}
              onChange={(e) => setReviewForm((f) => ({ ...f, comment: e.target.value }))}
              placeholder="Share what you liked about this product..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReviewTarget(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-store-primary text-white text-sm font-semibold"
              >
                Publish Review
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
