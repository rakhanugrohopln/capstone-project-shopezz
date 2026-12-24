import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Upload, X, Star, Plus, ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, extractErrorMessage } from '../../services/api.js';
import SafeImage from '../../components/common/SafeImage.jsx';
import { formatRupiah } from '../../utils/format.js';

export default function AdminProductFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const [categories, setCategories] = useState([]);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [form, setForm] = useState({
    name: '',
    sku: '',
    brand: '',
    categoryId: '',
    subcategory: '',
    shortDescription: '',
    description: '',
    originalPrice: '',
    costPrice: '',
    discountPercentage: 0,
    stock: 10,
    lowStockThreshold: 5,
    sizesText: 'One Size',
    colorsText: 'Classic',
    gender: 'Unisex',
    weightGrams: 300,
    isFeatured: false,
    isRecommended: false,
    status: 'active',
    images: [],
    specifications: [{ key: '', value: '' }],
  });

  useEffect(() => {
    document.title = `${isEdit ? 'Edit' : 'Add'} Product — ShopEZ Administrator`;
    api.get('/admin/categories').then((r) => {
      const cats = r.data?.categories || [];
      setCategories(cats);
      if (!isEdit && cats.length > 0) {
        setForm((f) => ({ ...f, categoryId: f.categoryId || cats[0]._id }));
      }
    });

    if (isEdit) {
      api.get(`/admin/products/${id}`).then((r) => {
        const p = r.data?.product;
        if (!p) return;
        setForm({
          name: p.name || '',
          sku: p.sku || '',
          brand: p.brand || '',
          categoryId: p.categoryId || '',
          subcategory: p.subcategory || '',
          shortDescription: p.shortDescription || '',
          description: p.description || '',
          originalPrice: p.originalPrice ?? '',
          costPrice: p.costPrice ?? '',
          discountPercentage: p.discountPercentage ?? 0,
          stock: p.stock ?? 0,
          lowStockThreshold: p.lowStockThreshold ?? 5,
          sizesText: (p.sizes || []).join(', '),
          colorsText: (p.colors || []).join(', '),
          gender: p.gender || 'Unisex',
          weightGrams: p.weightGrams ?? 300,
          isFeatured: Boolean(p.isFeatured),
          isRecommended: Boolean(p.isRecommended),
          status: p.status || 'active',
          images: p.images?.length ? p.images : p.mainImg ? [{ url: p.mainImg, alt: p.name, isPrimary: true }] : [],
          specifications: p.specifications?.length ? p.specifications : [{ key: '', value: '' }],
        });
      });
    }
  }, [id, isEdit]);

  const sellingPrice = Math.max(
    0,
    Math.round(Number(form.originalPrice || 0) * (1 - Math.min(95, Math.max(0, Number(form.discountPercentage || 0))) / 100))
  );

  const selectedCat = categories.find((c) => c._id === form.categoryId);

  const handleUploadFiles = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const fd = new FormData();
    files.forEach((f) => fd.append('images', f));
    setUploading(true);
    try {
      const { data } = await api.post('/admin/upload', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const added = (data.files || []).map((f, i) => ({
        url: f.url,
        alt: form.name || 'Product image',
        isPrimary: form.images.length === 0 && i === 0,
      }));
      setForm((prev) => ({ ...prev, images: [...prev.images, ...added] }));
      toast.success(`${added.length} image(s) uploaded.`);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Image upload failed.'));
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (targetStatus) => {
    if (!form.name.trim() || !form.categoryId || !form.originalPrice) {
      toast.error('Product name, category, and original price are required.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        sku: form.sku.trim() || undefined,
        brand: form.brand.trim() || 'ShopEZ Select',
        categoryId: form.categoryId,
        subcategory: form.subcategory.trim(),
        shortDescription: form.shortDescription.trim(),
        description: form.description.trim() || form.shortDescription.trim(),
        originalPrice: Number(form.originalPrice),
        costPrice: Number(form.costPrice || Math.round(Number(form.originalPrice) * 0.6)),
        discountPercentage: Number(form.discountPercentage || 0),
        stock: Number.parseInt(form.stock, 10) || 0,
        lowStockThreshold: Number.parseInt(form.lowStockThreshold, 10) || 5,
        sizes: form.sizesText.split(',').map((s) => s.trim()).filter(Boolean),
        colors: form.colorsText.split(',').map((s) => s.trim()).filter(Boolean),
        gender: form.gender,
        weightGrams: Number(form.weightGrams || 250),
        isFeatured: form.isFeatured,
        isRecommended: form.isRecommended,
        status: targetStatus || form.status,
        images: form.images,
        specifications: form.specifications.filter((s) => s.key.trim() && s.value.trim()),
      };

      if (isEdit) {
        await api.patch(`/admin/products/${id}`, payload);
        toast.success('Product updated successfully.');
      } else {
        await api.post('/admin/products', payload);
        toast.success('Product created successfully.');
      }
      navigate('/admin/products');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not save product.'));
    } finally {
      setSaving(false);
    }
  };

  const inputCls =
    'w-full rounded-lg bg-admin-secondary border border-admin-border px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-admin-primary';
  const labelCls = 'block text-xs font-semibold text-slate-300 mb-1';

  return (
    <div className="max-w-5xl space-y-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <Link to="/admin/products" className="inline-flex items-center gap-1 text-xs text-admin-muted hover:text-white mb-1">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to All Products
          </Link>
          <h2 className="text-xl font-bold text-white">{isEdit ? 'Edit Product' : 'Add New Product'}</h2>
        </div>
      </div>

      <div className="bg-admin-card border border-admin-border rounded-2xl p-6 space-y-6">
        {/* Basic Info */}
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className={labelCls}>Product Name *</label>
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputCls} placeholder="e.g., Classic Gold Cuff Bracelet" />
          </div>
          <div>
            <label className={labelCls}>SKU (leave blank for auto-generation)</label>
            <input value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value.toUpperCase() })} className={inputCls} placeholder="SEZ-FA-100" />
          </div>
          <div>
            <label className={labelCls}>Brand</label>
            <input value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} className={inputCls} placeholder="e.g., Aurelia Studio" />
          </div>
          <div>
            <label className={labelCls}>Category *</label>
            <select value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value, subcategory: '' })} className={inputCls}>
              {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className={labelCls}>Subcategory</label>
            <select value={form.subcategory} onChange={(e) => setForm({ ...form, subcategory: e.target.value })} className={inputCls}>
              <option value="">Select subcategory</option>
              {(selectedCat?.subcategories || []).map((s) => <option key={s.slug} value={s.name}>{s.name}</option>)}
            </select>
          </div>
        </div>

        {/* Descriptions */}
        <div className="space-y-4">
          <div>
            <label className={labelCls}>Short Description</label>
            <input value={form.shortDescription} onChange={(e) => setForm({ ...form, shortDescription: e.target.value })} className={inputCls} placeholder="Concise summary for product cards" />
          </div>
          <div>
            <label className={labelCls}>Full Description</label>
            <textarea rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={inputCls} placeholder="Detailed product features, materials, and care instructions" />
          </div>
        </div>

        {/* Pricing & Stock */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 p-4 rounded-xl bg-admin-secondary border border-admin-border">
          <div>
            <label className={labelCls}>Original Price (IDR) *</label>
            <input type="number" min="0" value={form.originalPrice} onChange={(e) => setForm({ ...form, originalPrice: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Cost Price (IDR)</label>
            <input type="number" min="0" value={form.costPrice} onChange={(e) => setForm({ ...form, costPrice: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Discount (%)</label>
            <input type="number" min="0" max="95" value={form.discountPercentage} onChange={(e) => setForm({ ...form, discountPercentage: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Selling Price (Auto)</label>
            <div className="h-[38px] px-3 rounded-lg bg-emerald-500/15 border border-emerald-500/40 flex items-center text-sm font-extrabold text-emerald-300">
              {formatRupiah(sellingPrice)}
            </div>
          </div>
          <div>
            <label className={labelCls}>Available Stock</label>
            <input type="number" min="0" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Min Stock Alert</label>
            <input type="number" min="0" value={form.lowStockThreshold} onChange={(e) => setForm({ ...form, lowStockThreshold: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Gender</label>
            <select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })} className={inputCls}>
              <option>Unisex</option><option>Men</option><option>Women</option><option>Kids</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>Weight (grams)</label>
            <input type="number" min="0" value={form.weightGrams} onChange={(e) => setForm({ ...form, weightGrams: e.target.value })} className={inputCls} />
          </div>
        </div>

        {/* Variants */}
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Available Sizes (comma separated)</label>
            <input value={form.sizesText} onChange={(e) => setForm({ ...form, sizesText: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Available Colors (comma separated)</label>
            <input value={form.colorsText} onChange={(e) => setForm({ ...form, colorsText: e.target.value })} className={inputCls} />
          </div>
        </div>

        {/* Images */}
        <div>
          <label className={labelCls}>Product Images (JPEG, PNG, WebP — max 5 MB each)</label>
          <div className="flex flex-wrap items-center gap-3 mt-2">
            {form.images.map((img, idx) => (
              <div key={img.url + idx} className="relative w-24 h-24 rounded-xl overflow-hidden border border-admin-border bg-slate-800">
                <SafeImage src={img.url} alt={img.alt} className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      images: prev.images.map((x, i) => ({ ...x, isPrimary: i === idx })),
                    }))
                  }
                  title="Set as cover image"
                  className={`absolute top-1 left-1 p-1 rounded-full ${img.isPrimary ? 'bg-amber-400 text-slate-950' : 'bg-black/60 text-white'}`}
                >
                  <Star className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      images: prev.images.filter((_, i) => i !== idx),
                    }))
                  }
                  className="absolute top-1 right-1 p-1 rounded-full bg-rose-600 text-white"
                  aria-label="Remove image"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
            <label className="w-24 h-24 rounded-xl border-2 border-dashed border-admin-border hover:border-admin-primary flex flex-col items-center justify-center cursor-pointer text-xs text-admin-muted hover:text-white">
              <Upload className="w-5 h-5 mb-1" />
              {uploading ? '...' : 'Upload'}
              <input type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={handleUploadFiles} className="hidden" />
            </label>
          </div>
        </div>

        {/* Specifications */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs font-semibold text-slate-300">Product Specifications</label>
            <button
              type="button"
              onClick={() => setForm((f) => ({ ...f, specifications: [...f.specifications, { key: '', value: '' }] }))}
              className="inline-flex items-center gap-1 text-xs font-semibold text-admin-primary hover:underline"
            >
              <Plus className="w-3.5 h-3.5" /> Add Row
            </button>
          </div>
          <div className="space-y-2">
            {form.specifications.map((spec, idx) => (
              <div key={idx} className="flex gap-2">
                <input
                  value={spec.key}
                  onChange={(e) => {
                    const next = [...form.specifications];
                    next[idx] = { ...next[idx], key: e.target.value };
                    setForm({ ...form, specifications: next });
                  }}
                  placeholder="Attribute (e.g., Material)"
                  className={inputCls}
                />
                <input
                  value={spec.value}
                  onChange={(e) => {
                    const next = [...form.specifications];
                    next[idx] = { ...next[idx], value: e.target.value };
                    setForm({ ...form, specifications: next });
                  }}
                  placeholder="Value (e.g., 18k Gold-Plated)"
                  className={inputCls}
                />
                <button
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, specifications: f.specifications.filter((_, i) => i !== idx) }))}
                  className="px-2.5 rounded-lg border border-admin-border text-rose-300 hover:bg-rose-950/50"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Toggles */}
        <div className="flex flex-wrap gap-6 text-sm text-slate-200">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={form.isFeatured} onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })} />
            Featured Product
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={form.isRecommended} onChange={(e) => setForm({ ...form, isRecommended: e.target.checked })} />
            Include in Recommended for You
          </label>
        </div>

        {/* Actions */}
        <div className="pt-4 border-t border-admin-border flex flex-wrap items-center justify-end gap-3">
          <Link to="/admin/products" className="px-4 py-2.5 rounded-lg border border-admin-border text-xs font-semibold text-slate-300 hover:bg-slate-800">
            Cancel
          </Link>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSubmit('draft')}
            className="px-4 py-2.5 rounded-lg border border-amber-500/50 text-amber-300 text-xs font-semibold hover:bg-amber-500/10"
          >
            Save as Draft
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSubmit('active')}
            className="px-6 py-2.5 rounded-lg bg-admin-primary hover:bg-blue-600 text-white text-xs font-bold disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Product'}
          </button>
        </div>
      </div>
    </div>
  );
}
