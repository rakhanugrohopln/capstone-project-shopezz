import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useStore } from '../../context/StoreContext.jsx';
import SafeImage from '../../components/common/SafeImage.jsx';

export default function CategoriesPage() {
  const { categories } = useStore();

  useEffect(() => {
    document.title = 'Categories — ShopEZ: One-Stop Shop for Online Purchases';
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <h1 className="text-2xl sm:text-3xl font-extrabold text-store-text tracking-tight">
        All Product Categories
      </h1>
      <p className="text-sm text-store-muted mt-1 mb-6">
        Explore all {categories.length} departments and jump straight into any subcategory.
      </p>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {categories.map((cat) => (
          <div
            key={cat._id}
            className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-card hover:shadow-card-hover transition flex flex-col"
          >
            <Link to={`/products?category=${cat.slug}`} className="flex items-center gap-4 p-4 bg-slate-50/80 border-b border-slate-100">
              <div className="w-20 h-20 rounded-xl overflow-hidden bg-white border border-slate-200 shrink-0">
                <SafeImage src={cat.image} alt={cat.name} className="w-full h-full object-cover" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-bold text-store-text hover:text-store-primary truncate">
                  {cat.name}
                </h2>
                <p className="text-xs text-store-muted mt-0.5 line-clamp-2">{cat.description}</p>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-store-primary mt-1.5">
                  {cat.productCount} products <ArrowRight className="w-3 h-3" />
                </span>
              </div>
            </Link>
            <div className="p-4 flex flex-wrap gap-2">
              {(cat.subcategories || []).map((sub) => (
                <Link
                  key={sub.slug}
                  to={`/products?category=${cat.slug}&subcategory=${encodeURIComponent(sub.name)}`}
                  className="px-3 py-1 rounded-full bg-indigo-50 text-indigo-800 hover:bg-store-primary hover:text-white text-xs font-medium transition"
                >
                  {sub.name}
                </Link>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
