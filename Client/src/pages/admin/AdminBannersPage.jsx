import React, { useState, useEffect } from 'react';
import { Plus, Upload, Edit3, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, extractErrorMessage } from '../../services/api.js';
import SafeImage from '../../components/common/SafeImage.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import ConfirmModal from '../../components/common/ConfirmModal.jsx';

export default function AdminBannersPage() {
  const [banners, setBanners] = useState([]);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState({
    title: '',
    subtitle: '',
    description: '',
    badgeText: '',
    buttonText: 'Shop Now',
    destinationLink: '/products',
    image: '',
    textPosition: 'right',
    displayOrder: 1,
    isActive: true,
  });

  const load = () => {
    api.get('/admin/banners').then((r) => setBanners(r.data?.banners || [])).catch(() => {});
  };

  useEffect(() => {
    document.title = 'Banner Management — ShopEZ Administrator';
    load();
  }, []);

  const uploadBannerImage = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('images', file);
    try {
      const { data } = await api.post('/admin/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      if (data.files?.[0]?.url) {
        setForm((f) => ({ ...f, image: data.files[0].url }));
        toast.success('Banner image uploaded.');
      }
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editing === 'new') {
        await api.post('/admin/banners', form);
        toast.success('Banner created.');
      } else {
        await api.patch(`/admin/banners/${editing._id}`, form);
        toast.success('Banner updated.');
      }
      setEditing(null);
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/admin/banners/${deleteTarget._id}`);
      toast.success('Banner deleted.');
      setDeleteTarget(null);
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white">Homepage Banners</h2>
          <p className="text-xs text-admin-muted">Upload promotional banners, schedule visibility, and configure destination links.</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditing('new');
            setForm({
              title: '', subtitle: '', description: '', badgeText: '', buttonText: 'Shop Now',
              destinationLink: '/products?deals=true', image: '/images/banners/banner-super-sale.jpg',
              textPosition: 'right', displayOrder: banners.length + 1, isActive: true,
            });
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-admin-primary text-xs font-bold text-white"
        >
          <Plus className="w-4 h-4" /> Add Banner
        </button>
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        {banners.map((b) => (
          <div key={b._id} className="bg-admin-card border border-admin-border rounded-xl overflow-hidden flex flex-col">
            <div className="relative h-44 bg-slate-900">
              <SafeImage src={b.image} alt={b.title} className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/30 to-transparent p-4 flex flex-col justify-end">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-extrabold text-white">{b.title}</h3>
                  <StatusBadge label={b.isActive ? 'Active' : 'Disabled'} tone={b.isActive ? 'green' : 'slate'} dark />
                </div>
                <p className="text-xs text-amber-200">{b.subtitle}</p>
              </div>
            </div>
            <div className="p-4 flex items-center justify-between gap-3 text-xs">
              <div className="text-admin-muted truncate">
                Order #{b.displayOrder} &bull; Link: <span className="text-slate-200">{b.destinationLink}</span>
              </div>
              <div className="flex gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setEditing(b);
                    setForm({
                      title: b.title, subtitle: b.subtitle || '', description: b.description || '',
                      badgeText: b.badgeText || '', buttonText: b.buttonText || 'Shop Now',
                      destinationLink: b.destinationLink || '/products', image: b.image,
                      textPosition: b.textPosition || 'right', displayOrder: b.displayOrder || 1,
                      isActive: b.isActive !== false,
                    });
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-slate-800 text-slate-200 hover:bg-admin-primary"
                >
                  <Edit3 className="w-3.5 h-3.5" /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(b)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-slate-800 text-rose-300 hover:bg-rose-600 hover:text-white"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <form onSubmit={handleSave} className="w-full max-w-lg bg-admin-card border border-admin-border rounded-2xl p-6 space-y-3 max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-bold text-white">{editing === 'new' ? 'Create Banner' : 'Edit Banner'}</h3>
            <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Banner title (e.g., SUPER SALE)" className="w-full rounded-lg bg-admin-secondary border border-admin-border px-3 py-2 text-sm text-white" />
            <input value={form.subtitle} onChange={(e) => setForm({ ...form, subtitle: e.target.value })} placeholder="Subtitle" className="w-full rounded-lg bg-admin-secondary border border-admin-border px-3 py-2 text-sm text-white" />
            <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Description" className="w-full rounded-lg bg-admin-secondary border border-admin-border px-3 py-2 text-sm text-white" />
            <div className="grid grid-cols-2 gap-3">
              <input value={form.badgeText} onChange={(e) => setForm({ ...form, badgeText: e.target.value })} placeholder="Badge label" className="rounded-lg bg-admin-secondary border border-admin-border px-3 py-2 text-sm text-white" />
              <input value={form.buttonText} onChange={(e) => setForm({ ...form, buttonText: e.target.value })} placeholder="Button text" className="rounded-lg bg-admin-secondary border border-admin-border px-3 py-2 text-sm text-white" />
            </div>
            <input value={form.destinationLink} onChange={(e) => setForm({ ...form, destinationLink: e.target.value })} placeholder="/products?deals=true" className="w-full rounded-lg bg-admin-secondary border border-admin-border px-3 py-2 text-sm text-white" />
            <div className="flex gap-2">
              <input required value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} placeholder="Image URL" className="flex-1 rounded-lg bg-admin-secondary border border-admin-border px-3 py-2 text-sm text-white" />
              <label className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-slate-800 border border-admin-border text-xs text-white cursor-pointer">
                <Upload className="w-4 h-4" /> Upload
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={uploadBannerImage} className="hidden" />
              </label>
            </div>
            <div className="grid grid-cols-3 gap-3 items-center text-xs text-slate-300">
              <input type="number" value={form.displayOrder} onChange={(e) => setForm({ ...form, displayOrder: Number(e.target.value) })} className="rounded-lg bg-admin-secondary border border-admin-border px-3 py-2 text-sm text-white" />
              <select value={form.textPosition} onChange={(e) => setForm({ ...form, textPosition: e.target.value })} className="rounded-lg bg-admin-secondary border border-admin-border px-3 py-2 text-sm text-white">
                <option value="right">Text Right</option><option value="left">Text Left</option>
              </select>
              <label className="inline-flex items-center gap-2">
                <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} /> Active
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditing(null)} className="px-4 py-2 rounded-lg border border-admin-border text-xs text-slate-300">Cancel</button>
              <button type="submit" className="px-5 py-2 rounded-lg bg-admin-primary text-xs font-bold text-white">Save Banner</button>
            </div>
          </form>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Banner?"
        message={`Delete promotional banner "${deleteTarget?.title}"?`}
        confirmText="Delete"
        danger
        dark
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
