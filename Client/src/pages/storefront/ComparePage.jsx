import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeftRight, X, ShoppingCart } from 'lucide-react';
import { useStore } from '../../context/StoreContext.jsx';
import SafeImage from '../../components/common/SafeImage.jsx';
import RatingStars from '../../components/common/RatingStars.jsx';
import { formatRupiah } from '../../utils/format.js';

export default function ComparePage() {
  const { compareProducts, removeFromCompare, clearCompare, addToCart, refreshCompare } = useStore();

  useEffect(() => {
    document.title = 'Compare Products — ShopEZ: One-Stop Shop for Online Purchases';
    refreshCompare();
  }, [refreshCompare]);

  const allSpecKeys = Array.from(
    new Set(compareProducts.flatMap((p) => (p.specifications || []).map((s) => s.key)))
  );

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-store-text tracking-tight">
            Product Comparison ({compareProducts.length}/4)
          </h1>
          <p className="text-xs sm:text-sm text-store-muted mt-0.5">
            Compare up to four products side-by-side across price, discounts, ratings, and specifications.
          </p>
        </div>
        {compareProducts.length > 0 && (
          <button
            type="button"
            onClick={clearCompare}
            className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold hover:bg-slate-50"
          >
            Clear All
          </button>
        )}
      </div>

      {compareProducts.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-card">
          <ArrowLeftRight className="w-12 h-12 mx-auto text-slate-300" />
          <h2 className="mt-4 text-lg font-bold text-store-text">Nothing to compare yet</h2>
          <p className="text-sm text-store-muted mt-1">
            Use the compare button on any product card to add up to 4 items here.
          </p>
          <Link to="/products" className="mt-5 inline-block px-6 py-2.5 rounded-xl bg-store-primary text-white text-sm font-bold">
            Browse Products
          </Link>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-card overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm border-collapse">
            <thead>
              <tr className="border-b border-slate-200">
                <th className="w-44 text-left p-4 text-xs font-bold uppercase text-store-muted bg-slate-50">Feature</th>
                {compareProducts.map((p) => (
                  <th key={p._id} className="p-4 text-left align-top border-l border-slate-100">
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => removeFromCompare(p._id)}
                        aria-label={`Remove ${p.name}`}
                        className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-slate-100 hover:bg-rose-100 hover:text-rose-600 flex items-center justify-center"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                      <Link to={`/products/${p._id}`} className="block w-32 h-32 mx-auto mb-3 rounded-lg overflow-hidden bg-slate-50 border">
                        <SafeImage src={p.mainImg} alt={p.name} className="w-full h-full object-cover" />
                      </Link>
                      <Link to={`/products/${p._id}`} className="font-bold text-store-text hover:text-store-primary line-clamp-2">
                        {p.name}
                      </Link>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="p-4 font-semibold bg-slate-50 text-xs uppercase text-store-muted">Brand</td>
                {compareProducts.map((p) => (
                  <td key={p._id} className="p-4 border-l border-slate-100">{p.brand}</td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold bg-slate-50 text-xs uppercase text-store-muted">Selling Price</td>
                {compareProducts.map((p) => (
                  <td key={p._id} className="p-4 border-l border-slate-100 font-extrabold text-store-primary">
                    {formatRupiah(p.finalPrice)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold bg-slate-50 text-xs uppercase text-store-muted">Discount</td>
                {compareProducts.map((p) => (
                  <td key={p._id} className="p-4 border-l border-slate-100">
                    {p.discountPercentage > 0 ? (
                      <span className="text-emerald-600 font-semibold">{p.discountPercentage}% OFF</span>
                    ) : (
                      '-'
                    )}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold bg-slate-50 text-xs uppercase text-store-muted">Rating</td>
                {compareProducts.map((p) => (
                  <td key={p._id} className="p-4 border-l border-slate-100">
                    <RatingStars rating={p.rating} reviewCount={p.reviewCount} />
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold bg-slate-50 text-xs uppercase text-store-muted">Availability</td>
                {compareProducts.map((p) => (
                  <td key={p._id} className="p-4 border-l border-slate-100">
                    <span className={`font-semibold ${p.stock > 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                      {p.stock > 0 ? `In Stock (${p.stock})` : 'Out of Stock'}
                    </span>
                  </td>
                ))}
              </tr>
              {allSpecKeys.map((key) => (
                <tr key={key}>
                  <td className="p-4 font-semibold bg-slate-50 text-xs uppercase text-store-muted">{key}</td>
                  {compareProducts.map((p) => {
                    const spec = (p.specifications || []).find((s) => s.key === key);
                    return (
                      <td key={p._id} className="p-4 border-l border-slate-100 text-xs text-slate-700">
                        {spec ? spec.value : '-'}
                      </td>
                    );
                  })}
                </tr>
              ))}
              <tr>
                <td className="p-4 bg-slate-50" />
                {compareProducts.map((p) => (
                  <td key={p._id} className="p-4 border-l border-slate-100">
                    <button
                      type="button"
                      disabled={p.stock <= 0}
                      onClick={() =>
                        addToCart({
                          productId: p._id,
                          quantity: 1,
                          selectedSize: p.sizes?.[0] || '',
                          selectedColor: p.colors?.[0] || '',
                        })
                      }
                      className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-store-primary text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-40"
                    >
                      <ShoppingCart className="w-3.5 h-3.5" /> Add to Cart
                    </button>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
