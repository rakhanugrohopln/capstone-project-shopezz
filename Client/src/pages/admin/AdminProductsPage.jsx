import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Download, Edit3, Copy, Archive, RotateCcw } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, extractErrorMessage } from '../../services/api.js';
import SafeImage from '../../components/common/SafeImage.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import ConfirmModal from '../../components/common/ConfirmModal.jsx';
import Pagination from '../../components/common/Pagination.jsx';
import { formatRupiah, formatDate } from '../../utils/format.js';

export default function AdminProductsPage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 1 });
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('all');
  const [status, setStatus] = useState('');
  const [stockState, setStockState] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [archiveTarget, setArchiveTarget] = useState(null);

  const load = useCallback(() => {
    setLoading(true);
    api
      .get('/admin/products', {
        params: {
          q: q || undefined,
          category: category !== 'all' ? category : undefined,
          status: status || undefined,
          stockState: stockState || undefined,
          page,
          limit: 12,
        },
      })
      .then((res) => {
        setProducts(res.data?.products || []);
        setPagination(res.data?.pagination || { page: 1, total: 0, totalPages: 1 });
      })
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
  }, [q, category, status, stockState, page]);

  useEffect(() => {
    document.title = 'Product Management — ShopEZ Administrator';
    api.get('/admin/categories').then((r) => setCategories(r.data?.categories || [])).catch(() => {});
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleDuplicate = async (id) => {
    try {
      await api.post(`/admin/products/${id}/duplicate`);
      toast.success('Product duplicated as draft.');
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleArchive = async () => {
    if (!archiveTarget) return;
    try {
      await api.delete(`/admin/products/${archiveTarget._id}`);
      toast.success('Product archived (historical orders preserved).');
      setArchiveTarget(null);
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleRestore = async (id) => {
    try {
      await api.patch(`/admin/products/${id}/restore`);
      toast.success('Product restored to active catalog.');
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white">All Products ({pagination.total})</h2>
          <p className="text-xs text-admin-muted">Manage catalog listings, pricing, discounts, and archival state.</p>
        </div>
        <div className="flex items-center gap-2">
          <a
            href="/api/admin/products/export/csv"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-admin-border bg-admin-card text-xs font-semibold text-slate-200 hover:bg-slate-800"
          >
            <Download className="w-4 h-4" /> Export CSV
          </a>
          <Link
            to="/admin/products/new"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-admin-primary hover:bg-blue-600 text-xs font-bold text-white"
          >
            <Plus className="w-4 h-4" /> Add Product
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-admin-card border border-admin-border rounded-xl p-4 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder="Search name, SKU, brand..."
            className="w-full rounded-lg bg-admin-secondary border border-admin-border pl-9 pr-3 py-2 text-xs text-white focus:outline-none focus:ring-2 focus:ring-admin-primary"
          />
        </div>
        <select
          value={category}
          onChange={(e) => { setCategory(e.target.value); setPage(1); }}
          className="rounded-lg bg-admin-secondary border border-admin-border px-3 py-2 text-xs text-white"
        >
          <option value="all">All Categories</option>
          {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
        </select>
        <select
          value={status}
          onChange={(e) => { setStatus(e.target.value); setPage(1); }}
          className="rounded-lg bg-admin-secondary border border-admin-border px-3 py-2 text-xs text-white"
        >
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="draft">Draft</option>
          <option value="archived">Archived</option>
        </select>
        <select
          value={stockState}
          onChange={(e) => { setStockState(e.target.value); setPage(1); }}
          className="rounded-lg bg-admin-secondary border border-admin-border px-3 py-2 text-xs text-white"
        >
          <option value="">All Stock</option>
          <option value="in">Healthy Stock</option>
          <option value="low">Low Stock</option>
          <option value="out">Out of Stock</option>
        </select>
      </div>

      {/* Products Table */}
      <div className="bg-admin-card border border-admin-border rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[960px] text-xs">
            <thead className="bg-admin-secondary text-admin-muted uppercase tracking-wider border-b border-admin-border">
              <tr>
                <th className="text-left px-4 py-3">Product</th>
                <th className="text-left px-3 py-3">SKU</th>
                <th className="text-left px-3 py-3">Category</th>
                <th className="text-right px-3 py-3">Original</th>
                <th className="text-center px-3 py-3">Discount</th>
                <th className="text-right px-3 py-3">Selling</th>
                <th className="text-center px-3 py-3">Stock</th>
                <th className="text-center px-3 py-3">Status</th>
                <th className="text-left px-3 py-3">Updated</th>
                <th className="text-right px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-admin-border/60">
              {loading ? (
                <tr><td colSpan={10} className="py-12 text-center text-admin-muted">Loading catalog...</td></tr>
              ) : products.length === 0 ? (
                <tr><td colSpan={10} className="py-12 text-center text-admin-muted">No products match your filter.</td></tr>
              ) : (
                products.map((p) => (
                  <tr key={p._id} className="hover:bg-slate-800/40">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <SafeImage src={p.mainImg} alt={p.name} className="w-10 h-10 rounded-lg object-cover bg-slate-800 shrink-0" />
                        <div className="min-w-0">
                          <p className="font-semibold text-white truncate max-w-[200px]">{p.name}</p>
                          <p className="text-[11px] text-admin-muted">{p.brand}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3 font-mono text-slate-300">{p.sku}</td>
                    <td className="px-3 py-3 text-slate-300">{p.categoryName}</td>
                    <td className="px-3 py-3 text-right text-slate-400">{formatRupiah(p.originalPrice)}</td>
                    <td className="px-3 py-3 text-center text-amber-300 font-semibold">{p.discountPercentage}%</td>
                    <td className="px-3 py-3 text-right font-bold text-white">{formatRupiah(p.finalPrice)}</td>
                    <td className="px-3 py-3 text-center">
                      <StatusBadge
                        label={String(p.stock)}
                        tone={p.stock === 0 ? 'red' : p.stock <= p.lowStockThreshold ? 'amber' : 'green'}
                        dark
                      />
                    </td>
                    <td className="px-3 py-3 text-center">
                      <StatusBadge
                        label={p.status}
                        tone={p.status === 'active' ? 'green' : p.status === 'draft' ? 'amber' : 'slate'}
                        dark
                      />
                    </td>
                    <td className="px-3 py-3 text-slate-400 whitespace-nowrap">{formatDate(p.updatedAt)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          to={`/admin/products/${p._id}/edit`}
                          title="Edit product"
                          className="p-1.5 rounded-md bg-slate-800 hover:bg-admin-primary text-slate-200 hover:text-white"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDuplicate(p._id)}
                          title="Duplicate product"
                          className="p-1.5 rounded-md bg-slate-800 hover:bg-indigo-600 text-slate-200"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        {p.status === 'archived' ? (
                          <button
                            type="button"
                            onClick={() => handleRestore(p._id)}
                            title="Restore product"
                            className="p-1.5 rounded-md bg-slate-800 hover:bg-emerald-600 text-emerald-300 hover:text-white"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setArchiveTarget(p)}
                            title="Archive product"
                            className="p-1.5 rounded-md bg-slate-800 hover:bg-rose-600 text-rose-300 hover:text-white"
                          >
                            <Archive className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Pagination page={pagination.page} totalPages={pagination.totalPages} onPageChange={setPage} dark />

      <ConfirmModal
        open={Boolean(archiveTarget)}
        title="Archive Product?"
        message={`Archive "${archiveTarget?.name}" (${archiveTarget?.sku})? It will be hidden from the storefront while preserving all historical order snapshots.`}
        confirmText="Archive Product"
        danger
        dark
        onConfirm={handleArchive}
        onCancel={() => setArchiveTarget(null)}
      />
    </div>
  );
}
