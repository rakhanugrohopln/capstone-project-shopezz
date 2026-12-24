import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Edit3 } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, extractErrorMessage } from '../../services/api.js';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import { formatRupiah, formatDate } from '../../utils/format.js';

export default function AdminPromotionsPage() {
  const [promos, setPromos] = useState([]);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    name: '',
    code: '',
    description: '',
    type: 'coupon',
    discountType: 'percentage',
    discountValue: 10,
    minPurchase: 0,
    maxDiscount: '',
    usageLimit: '',
    startDate: new Date().toISOString().slice(0, 10),
    endDate: new Date(Date.now() + 90 * 86400000).toISOString().slice(0, 10),
    status: 'active',
  });

  const load = () => {
    api.get('/admin/promotions').then((r) => setPromos(r.data?.promotions || [])).catch(() => {});
  };

  useEffect(() => {
    document.title = 'Discounts & Promotions — ShopEZ Administrator';
    load();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editing === 'new') {
        await api.post('/admin/promotions', form);
        toast.success('Promotion created.');
      } else {
        await api.patch(`/admin/promotions/${editing._id}`, form);
        toast.success('Promotion updated.');
      }
      setEditing(null);
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/admin/promotions/${id}`);
      toast.success('Promotion deleted.');
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white">Discounts and Promotions</h2>
          <p className="text-xs text-admin-muted">Manage coupon codes, percentage/fixed discounts, validity dates, and usage limits.</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditing('new');
            setForm({
              name: '', code: '', description: '', type: 'coupon', discountType: 'percentage',
              discountValue: 10, minPurchase: 100000, maxDiscount: '', usageLimit: '',
              startDate: new Date().toISOString().slice(0, 10),
              endDate: new Date(Date.now() + 90 * 86400000).toISOString().slice(0, 10),
              status: 'active',
            });
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-admin-primary text-xs font-bold text-white"
        >
          <Plus className="w-4 h-4" /> Create Discount
        </button>
      </div>

      <div className="bg-admin-card border border-admin-border rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-xs">
            <thead className="bg-admin-secondary text-admin-muted uppercase border-b border-admin-border">
              <tr>
                <th className="text-left px-4 py-3">Campaign</th>
                <th className="text-left px-3 py-3">Code</th>
                <th className="text-center px-3 py-3">Discount</th>
                <th className="text-right px-3 py-3">Min Purchase</th>
                <th className="text-center px-3 py-3">Usage</th>
                <th className="text-left px-3 py-3">Valid Dates</th>
                <th className="text-center px-3 py-3">Status</th>
                <th className="text-right px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-admin-border/60">
              {promos.map((p) => (
                <tr key={p._id} className="hover:bg-slate-800/40">
                  <td className="px-4 py-3 font-semibold text-white">{p.name}</td>
                  <td className="px-3 py-3 font-mono text-amber-300">{p.code || '-'}</td>
                  <td className="px-3 py-3 text-center text-emerald-300 font-bold">
                    {p.discountType === 'percentage' ? `${p.discountValue}%` : formatRupiah(p.discountValue)}
                  </td>
                  <td className="px-3 py-3 text-right text-slate-300">{formatRupiah(p.minPurchase)}</td>
                  <td className="px-3 py-3 text-center text-slate-300">
                    {p.usedCount}{p.usageLimit ? ` / ${p.usageLimit}` : ''}
                  </td>
                  <td className="px-3 py-3 text-slate-400 whitespace-nowrap">
                    {formatDate(p.startDate)} – {formatDate(p.endDate)}
                  </td>
                  <td className="px-3 py-3 text-center">
                    <StatusBadge label={p.status} tone={p.status === 'active' ? 'green' : 'slate'} dark />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(p);
                          setForm({
                            name: p.name, code: p.code || '', description: p.description || '', type: p.type,
                            discountType: p.discountType, discountValue: p.discountValue, minPurchase: p.minPurchase,
                            maxDiscount: p.maxDiscount || '', usageLimit: p.usageLimit || '',
                            startDate: new Date(p.startDate).toISOString().slice(0, 10),
                            endDate: new Date(p.endDate).toISOString().slice(0, 10), status: p.status,
                          });
                        }}
                        className="p-1.5 rounded bg-slate-800 hover:bg-admin-primary text-slate-200"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button type="button" onClick={() => handleDelete(p._id)} className="p-1.5 rounded bg-slate-800 hover:bg-rose-600 text-rose-300 hover:text-white">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <form onSubmit={handleSave} className="w-full max-w-md bg-admin-card border border-admin-border rounded-2xl p-6 space-y-3">
            <h3 className="text-lg font-bold text-white">{editing === 'new' ? 'Create Promotion' : 'Edit Promotion'}</h3>
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Campaign name" className="w-full rounded-lg bg-admin-secondary border border-admin-border px-3 py-2 text-sm text-white" />
            <input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="Promo code (e.g., SAVE15)" className="w-full rounded-lg bg-admin-secondary border border-admin-border px-3 py-2 text-sm text-white uppercase" />
            <div className="grid grid-cols-2 gap-3">
              <select value={form.discountType} onChange={(e) => setForm({ ...form, discountType: e.target.value })} className="rounded-lg bg-admin-secondary border border-admin-border px-3 py-2 text-sm text-white">
                <option value="percentage">Percentage (%)</option><option value="fixed">Fixed Amount (IDR)</option>
              </select>
              <input type="number" min="1" required value={form.discountValue} onChange={(e) => setForm({ ...form, discountValue: Number(e.target.value) })} placeholder="Value" className="rounded-lg bg-admin-secondary border border-admin-border px-3 py-2 text-sm text-white" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input type="number" min="0" value={form.minPurchase} onChange={(e) => setForm({ ...form, minPurchase: Number(e.target.value) })} placeholder="Min purchase" className="rounded-lg bg-admin-secondary border border-admin-border px-3 py-2 text-sm text-white" />
              <input type="number" min="1" value={form.usageLimit} onChange={(e) => setForm({ ...form, usageLimit: e.target.value })} placeholder="Usage limit (opt)" className="rounded-lg bg-admin-secondary border border-admin-border px-3 py-2 text-sm text-white" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input type="date" required value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} className="rounded-lg bg-admin-secondary border border-admin-border px-3 py-2 text-sm text-white" />
              <input type="date" required value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} className="rounded-lg bg-admin-secondary border border-admin-border px-3 py-2 text-sm text-white" />
            </div>
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="w-full rounded-lg bg-admin-secondary border border-admin-border px-3 py-2 text-sm text-white">
              <option value="active">Active</option><option value="inactive">Inactive</option>
            </select>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditing(null)} className="px-4 py-2 rounded-lg border border-admin-border text-xs text-slate-300">Cancel</button>
              <button type="submit" className="px-5 py-2 rounded-lg bg-admin-primary text-xs font-bold text-white">Save</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
