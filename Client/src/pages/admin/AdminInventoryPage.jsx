import React, { useState, useEffect, useCallback } from 'react';
import { Search, SlidersHorizontal } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, extractErrorMessage } from '../../services/api.js';
import SafeImage from '../../components/common/SafeImage.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import Pagination from '../../components/common/Pagination.jsx';
import { formatRupiah, formatDateTime } from '../../utils/format.js';

export default function AdminInventoryPage() {
  const [data, setData] = useState({ items: [], summary: {}, recentMovements: [], pagination: { page: 1, totalPages: 1 } });
  const [q, setQ] = useState('');
  const [state, setState] = useState('all');
  const [page, setPage] = useState(1);
  const [adjustTarget, setAdjustTarget] = useState(null);
  const [adjustForm, setAdjustForm] = useState({ movementType: 'stock_in', quantity: 5, reason: '', lowStockThreshold: '' });

  const load = useCallback(() => {
    api
      .get('/admin/inventory', { params: { q: q || undefined, state, page, limit: 15 } })
      .then((res) => setData(res.data))
      .catch(() => {});
  }, [q, state, page]);

  useEffect(() => {
    document.title = 'Inventory Management — ShopEZ Administrator';
    load();
  }, [load]);

  const handleAdjust = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/admin/inventory/${adjustTarget._id}/adjust`, {
        movementType: adjustForm.movementType,
        quantity: Number.parseInt(adjustForm.quantity, 10),
        reason: adjustForm.reason,
        lowStockThreshold: adjustForm.lowStockThreshold !== '' ? Number.parseInt(adjustForm.lowStockThreshold, 10) : undefined,
      });
      toast.success('Inventory updated and movement recorded.');
      setAdjustTarget(null);
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const s = data.summary || {};

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          ['Total SKUs', s.totalSkus || 0],
          ['Total Units', s.totalUnits || 0],
          ['Inventory Value', formatRupiah(s.totalValue)],
          ['Low Stock SKUs', s.lowStock || 0],
          ['Out of Stock SKUs', s.outOfStock || 0],
        ].map(([lbl, val]) => (
          <div key={lbl} className="bg-admin-card border border-admin-border rounded-xl p-4">
            <p className="text-[11px] uppercase tracking-wider font-semibold text-admin-muted">{lbl}</p>
            <p className="mt-1 text-xl font-extrabold text-white">{val}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="bg-admin-card border border-admin-border rounded-xl p-4 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={q}
            onChange={(e) => { setQ(e.target.value); setPage(1); }}
            placeholder="Search SKU or product name..."
            className="w-full rounded-lg bg-admin-secondary border border-admin-border pl-9 pr-3 py-2 text-xs text-white"
          />
        </div>
        <select
          value={state}
          onChange={(e) => { setState(e.target.value); setPage(1); }}
          className="rounded-lg bg-admin-secondary border border-admin-border px-3 py-2 text-xs text-white"
        >
          <option value="all">All Stock Levels</option>
          <option value="low">Low Stock Alerts</option>
          <option value="out">Out of Stock</option>
          <option value="healthy">Healthy Stock</option>
        </select>
      </div>

      {/* Stock Table */}
      <div className="bg-admin-card border border-admin-border rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-xs">
            <thead className="bg-admin-secondary text-admin-muted uppercase border-b border-admin-border">
              <tr>
                <th className="text-left px-4 py-3">Product</th>
                <th className="text-left px-3 py-3">SKU</th>
                <th className="text-center px-3 py-3">Stock</th>
                <th className="text-center px-3 py-3">Threshold</th>
                <th className="text-right px-3 py-3">Valuation</th>
                <th className="text-center px-3 py-3">Health</th>
                <th className="text-right px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-admin-border/60">
              {data.items.map((p) => (
                <tr key={p._id} className="hover:bg-slate-800/40">
                  <td className="px-4 py-3 flex items-center gap-2.5">
                    <SafeImage src={p.mainImg} alt={p.name} className="w-9 h-9 rounded-md object-cover bg-slate-800" />
                    <span className="font-semibold text-white">{p.name}</span>
                  </td>
                  <td className="px-3 py-3 font-mono text-slate-300">{p.sku}</td>
                  <td className="px-3 py-3 text-center font-bold text-white">{p.stock}</td>
                  <td className="px-3 py-3 text-center text-slate-400">{p.lowStockThreshold}</td>
                  <td className="px-3 py-3 text-right text-slate-200">{formatRupiah(p.stock * p.finalPrice)}</td>
                  <td className="px-3 py-3 text-center">
                    <StatusBadge
                      label={p.stock === 0 ? 'Out of Stock' : p.stock <= p.lowStockThreshold ? 'Low Stock' : 'Healthy'}
                      tone={p.stock === 0 ? 'red' : p.stock <= p.lowStockThreshold ? 'amber' : 'green'}
                      dark
                    />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setAdjustTarget(p);
                        setAdjustForm({
                          movementType: 'stock_in',
                          quantity: 5,
                          reason: '',
                          lowStockThreshold: String(p.lowStockThreshold),
                        });
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-admin-primary/20 text-blue-300 hover:bg-admin-primary hover:text-white font-semibold"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" /> Adjust
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Pagination page={data.pagination?.page || 1} totalPages={data.pagination?.totalPages || 1} onPageChange={setPage} dark />

      {/* Inventory Movement History */}
      <div className="bg-admin-card border border-admin-border rounded-xl p-5">
        <h3 className="text-sm font-bold text-white mb-3">Recent Inventory Movement History</h3>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-xs">
            <thead className="text-admin-muted border-b border-admin-border">
              <tr>
                <th className="text-left py-2">Date</th>
                <th className="text-left py-2">Product</th>
                <th className="text-left py-2">Type</th>
                <th className="text-center py-2">Prev &rarr; New</th>
                <th className="text-center py-2">Delta</th>
                <th className="text-left py-2">Reason</th>
                <th className="text-left py-2">By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-admin-border/50">
              {(data.recentMovements || []).map((m) => (
                <tr key={m._id}>
                  <td className="py-2 text-slate-400 whitespace-nowrap">{formatDateTime(m.createdAt)}</td>
                  <td className="py-2 text-white font-medium">{m.productName} <span className="text-admin-muted">({m.sku})</span></td>
                  <td className="py-2 capitalize text-slate-300">{m.movementType.replace(/_/g, ' ')}</td>
                  <td className="py-2 text-center text-slate-300">{m.previousStock} &rarr; {m.updatedStock}</td>
                  <td className={`py-2 text-center font-bold ${m.quantity >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {m.quantity >= 0 ? `+${m.quantity}` : m.quantity}
                  </td>
                  <td className="py-2 text-slate-300">{m.reason}</td>
                  <td className="py-2 text-slate-400">{m.performedBy}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Adjust Stock Modal */}
      {adjustTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <form onSubmit={handleAdjust} className="w-full max-w-md bg-admin-card border border-admin-border rounded-2xl p-6 space-y-4">
            <h3 className="text-lg font-bold text-white">Adjust Stock: {adjustTarget.name}</h3>
            <p className="text-xs text-admin-muted">SKU: {adjustTarget.sku} &bull; Current Stock: <strong className="text-white">{adjustTarget.stock}</strong></p>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Movement Type</label>
              <select
                value={adjustForm.movementType}
                onChange={(e) => setAdjustForm((f) => ({ ...f, movementType: e.target.value }))}
                className="w-full rounded-lg bg-admin-secondary border border-admin-border px-3 py-2 text-sm text-white"
              >
                <option value="stock_in">Stock In (Add units)</option>
                <option value="stock_out">Stock Out (Remove units)</option>
                <option value="adjustment">Exact Stock Count Adjustment</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Quantity</label>
                <input
                  type="number"
                  min="0"
                  required
                  value={adjustForm.quantity}
                  onChange={(e) => setAdjustForm((f) => ({ ...f, quantity: e.target.value }))}
                  className="w-full rounded-lg bg-admin-secondary border border-admin-border px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Reorder Threshold</label>
                <input
                  type="number"
                  min="0"
                  value={adjustForm.lowStockThreshold}
                  onChange={(e) => setAdjustForm((f) => ({ ...f, lowStockThreshold: e.target.value }))}
                  className="w-full rounded-lg bg-admin-secondary border border-admin-border px-3 py-2 text-sm text-white"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Reason</label>
              <input
                required
                value={adjustForm.reason}
                onChange={(e) => setAdjustForm((f) => ({ ...f, reason: e.target.value }))}
                placeholder="e.g., Supplier restock batch #12"
                className="w-full rounded-lg bg-admin-secondary border border-admin-border px-3 py-2 text-sm text-white"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setAdjustTarget(null)} className="px-4 py-2 rounded-lg border border-admin-border text-xs text-slate-300">
                Cancel
              </button>
              <button type="submit" className="px-5 py-2 rounded-lg bg-admin-primary text-white text-xs font-bold">
                Save Adjustment
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
