import React, { useState, useEffect } from 'react';
import { Plus, Edit3, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, extractErrorMessage } from '../../services/api.js';
import SafeImage from '../../components/common/SafeImage.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import ConfirmModal from '../../components/common/ConfirmModal.jsx';

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState({ name: '', description: '', image: '', subcategoriesText: '', displayOrder: 0, status: 'active' });

  const load = () => {
    api.get('/admin/categories').then((r) => setCategories(r.data?.categories || [])).catch(() => {});
  };

  useEffect(() => {
    document.title = 'Category Management — ShopEZ Administrator';
    load();
  }, []);

  const openNew = () => {
    setEditing('new');
    setForm({ name: '', description: '', image: '/images/products/gold-bangle.jpg', subcategoriesText: '', displayOrder: categories.length + 1, status: 'active' });
  };

  const openEdit = (cat) => {
    setEditing(cat);
    setForm({
      name: cat.name,
      description: cat.description || '',
      image: cat.image || '',
      subcategoriesText: (cat.subcategories || []).map((s) => s.name).join(', '),
      displayOrder: cat.displayOrder || 0,
      status: cat.status || 'active',
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const payload = {
      name: form.name,
      description: form.description,
      image: form.image,
      subcategories: form.subcategoriesText.split(',').map((s) => s.trim()).filter(Boolean),
      displayOrder: Number(form.displayOrder || 0),
      status: form.status,
    };
    try {
      if (editing === 'new') {
        await api.post('/admin/categories', payload);
        toast.success('Category created.');
      } else {
        await api.patch(`/admin/categories/${editing._id}`, payload);
        toast.success('Category updated.');
      }
      setEditing(null);
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/admin/categories/${deleteTarget._id}`);
      toast.success('Category deleted.');
      setDeleteTarget(null);
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
      setDeleteTarget(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white">Categories ({categories.length})</h2>
          <p className="text-xs text-admin-muted">Organize store departments and subcategories.</p>
        </div>
        <button type="button" onClick={openNew} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-admin-primary text-xs font-bold text-white">
          <Plus className="w-4 h-4" /> Add Category
        </button>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {categories.map((cat) => (
          <div key={cat._id} className="bg-admin-card border border-admin-border rounded-xl p-4 flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <SafeImage src={cat.image} alt={cat.name} className="w-14 h-14 rounded-lg object-cover bg-slate-800 shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold text-white truncate">{cat.name}</p>
                  <StatusBadge label={cat.status} tone={cat.status === 'active' ? 'green' : 'slate'} dark />
                </div>
                <p className="text-[11px] text-admin-muted mt-0.5">{cat.productCount} linked products &bull; Order #{cat.displayOrder}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(cat.subcategories || []).map((s) => (
                <span key={s.slug} className="text-[10px] px-2 py-0.5 rounded bg-admin-secondary border border-admin-border text-slate-300">
                  {s.name}
                </span>
              ))}
            </div>
            <div className="mt-auto pt-2 border-t border-admin-border flex justify-end gap-2">
              <button type="button" onClick={() => openEdit(cat)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 text-xs text-slate-200 hover:bg-admin-primary">
                <Edit3 className="w-3.5 h-3.5" /> Edit
              </button>
              <button type="button" onClick={() => setDeleteTarget(cat)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 text-xs text-rose-300 hover:bg-rose-600 hover:text-white">
                <Trash2 className="w-3.5 h-3.5" /> Delete
              </button>
            </div>
          </div>
        ))}
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <form onSubmit={handleSave} className="w-full max-w-md bg-admin-card border border-admin-border rounded-2xl p-6 space-y-4">
            <h3 className="text-lg font-bold text-white">{editing === 'new' ? 'Add Category' : 'Edit Category'}</h3>
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Category name" className="w-full rounded-lg bg-admin-secondary border border-admin-border px-3 py-2 text-sm text-white" />
            <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Description" className="w-full rounded-lg bg-admin-secondary border border-admin-border px-3 py-2 text-sm text-white" />
            <input value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} placeholder="Image URL" className="w-full rounded-lg bg-admin-secondary border border-admin-border px-3 py-2 text-sm text-white" />
            <input value={form.subcategoriesText} onChange={(e) => setForm({ ...form, subcategoriesText: e.target.value })} placeholder="Subcategories (comma separated)" className="w-full rounded-lg bg-admin-secondary border border-admin-border px-3 py-2 text-sm text-white" />
            <div className="grid grid-cols-2 gap-3">
              <input type="number" value={form.displayOrder} onChange={(e) => setForm({ ...form, displayOrder: e.target.value })} placeholder="Order" className="rounded-lg bg-admin-secondary border border-admin-border px-3 py-2 text-sm text-white" />
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="rounded-lg bg-admin-secondary border border-admin-border px-3 py-2 text-sm text-white">
                <option value="active">Active</option><option value="archived">Archived</option>
              </select>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditing(null)} className="px-4 py-2 rounded-lg border border-admin-border text-xs text-slate-300">Cancel</button>
              <button type="submit" className="px-5 py-2 rounded-lg bg-admin-primary text-xs font-bold text-white">Save</button>
            </div>
          </form>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Category?"
        message={`Delete "${deleteTarget?.name}"? Categories with linked products cannot be deleted to prevent orphaned records.`}
        confirmText="Delete"
        danger
        dark
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
