import React, { useState, useEffect } from 'react';
import { Eye, EyeOff, Star } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../services/api.js';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import { formatDateTime } from '../../utils/format.js';

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState([]);

  const load = () => {
    api.get('/admin/reviews').then((r) => setReviews(r.data?.reviews || [])).catch(() => {});
  };

  useEffect(() => {
    document.title = 'Product Reviews — ShopEZ Administrator';
    load();
  }, []);

  const toggle = async (id) => {
    const { data } = await api.patch(`/admin/reviews/${id}/toggle`);
    toast.success(data.message);
    load();
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-white">Verified Product Reviews ({reviews.length})</h2>
        <p className="text-xs text-admin-muted">Only delivered orders can produce verified reviews. Ratings recalculate automatically.</p>
      </div>

      {reviews.length === 0 ? (
        <div className="bg-admin-card border border-admin-border rounded-xl p-12 text-center text-xs text-admin-muted">
          No customer reviews submitted yet.
        </div>
      ) : (
        <div className="space-y-3">
          {reviews.map((r) => (
            <div key={r._id} className="bg-admin-card border border-admin-border rounded-xl p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold text-white">{r.productId?.name || 'Product'}</span>
                  <span className="text-xs text-admin-muted">by {r.customerName}</span>
                  <StatusBadge label={r.status} tone={r.status === 'published' ? 'green' : 'slate'} dark />
                </div>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((st) => (
                    <Star key={st} className={`w-3.5 h-3.5 ${st <= r.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-600'}`} />
                  ))}
                  <span className="text-[11px] text-admin-muted ml-2">Order {r.orderNumber} &bull; {formatDateTime(r.createdAt)}</span>
                </div>
                <p className="text-xs font-semibold text-slate-200">{r.title}</p>
                <p className="text-xs text-slate-400">{r.comment}</p>
              </div>
              <button
                type="button"
                onClick={() => toggle(r._id)}
                className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 border border-admin-border text-xs text-slate-200 hover:bg-admin-primary"
              >
                {r.status === 'published' ? <><EyeOff className="w-3.5 h-3.5" /> Hide</> : <><Eye className="w-3.5 h-3.5" /> Publish</>}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
