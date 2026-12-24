import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingCart, Heart, ArrowLeftRight, Zap, Eye } from 'lucide-react';
import SafeImage from '../common/SafeImage.jsx';
import RatingStars from '../common/RatingStars.jsx';
import { formatRupiah } from '../../utils/format.js';
import { useStore } from '../../context/StoreContext.jsx';

export default function ProductCard({ product }) {
  const navigate = useNavigate();
  const { addToCart, toggleWishlist, isInWishlist, addToCompare, isInCompare } = useStore();
  const outOfStock = product.stock <= 0;
  const wished = isInWishlist(product._id);
  const compared = isInCompare(product._id);

  const handleAddToCart = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    await addToCart({
      productId: product._id,
      quantity: 1,
      selectedSize: product.sizes?.[0] || '',
      selectedColor: product.colors?.[0] || '',
    });
  };

  const handleBuyNow = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    const res = await addToCart({
      productId: product._id,
      quantity: 1,
      selectedSize: product.sizes?.[0] || '',
      selectedColor: product.colors?.[0] || '',
      silent: true,
    });
    if (res.ok) navigate('/checkout');
  };

  return (
    <article className="group bg-white rounded-xl border border-slate-200/90 overflow-hidden shadow-card hover:shadow-card-hover transition-all duration-200 flex flex-col">
      <Link to={`/products/${product._id}`} className="relative block aspect-square bg-slate-50 overflow-hidden">
        <SafeImage
          src={product.mainImg || product.images?.[0]?.url}
          alt={product.name}
          loading="eager"
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />

        {product.discountPercentage > 0 && (
          <span className="absolute top-2.5 left-2.5 bg-red-600 text-white text-[11px] font-bold px-2 py-0.5 rounded-md shadow-sm">
            {product.discountPercentage}% OFF
          </span>
        )}

        {outOfStock && (
          <div className="absolute inset-0 bg-slate-900/45 flex items-center justify-center">
            <span className="bg-white/95 text-slate-900 text-xs font-bold px-3 py-1 rounded-full shadow">
              Out of Stock
            </span>
          </div>
        )}

        <div className="absolute top-2.5 right-2.5 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              toggleWishlist(product._id);
            }}
            aria-label={wished ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
            title={wished ? 'Saved in wishlist' : 'Add to wishlist'}
            className={`w-8 h-8 rounded-full flex items-center justify-center shadow-sm border transition ${
              wished
                ? 'bg-rose-50 border-rose-200 text-rose-600'
                : 'bg-white/95 border-slate-200 text-slate-600 hover:text-rose-600'
            }`}
          >
            <Heart className={`w-4 h-4 ${wished ? 'fill-rose-500' : ''}`} />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              addToCompare(product._id);
            }}
            aria-label={`Compare ${product.name}`}
            title={compared ? 'In comparison list' : 'Compare product'}
            className={`w-8 h-8 rounded-full flex items-center justify-center shadow-sm border transition ${
              compared
                ? 'bg-indigo-50 border-indigo-300 text-store-primary'
                : 'bg-white/95 border-slate-200 text-slate-600 hover:text-store-primary'
            }`}
          >
            <ArrowLeftRight className="w-4 h-4" />
          </button>
        </div>
      </Link>

      <div className="p-3.5 flex flex-col flex-1">
        <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-store-muted">
          <span className="truncate uppercase tracking-wide">{product.brand}</span>
          {!outOfStock && product.stock <= (product.lowStockThreshold || 5) && (
            <span className="text-amber-600 font-semibold whitespace-nowrap">
              Only {product.stock} left
            </span>
          )}
          {!outOfStock && product.stock > (product.lowStockThreshold || 5) && (
            <span className="text-emerald-600 whitespace-nowrap">In Stock</span>
          )}
        </div>

        <Link
          to={`/products/${product._id}`}
          className="mt-1 text-sm font-semibold text-store-text hover:text-store-primary line-clamp-2 min-h-[2.5rem] leading-snug"
        >
          {product.name}
        </Link>

        <div className="mt-1.5">
          <RatingStars rating={product.rating} reviewCount={product.reviewCount} />
        </div>

        <div className="mt-2.5 flex items-baseline flex-wrap gap-x-2 gap-y-0.5">
          <span className="text-base font-extrabold text-store-text">
            {formatRupiah(product.finalPrice)}
          </span>
          {product.discountPercentage > 0 && (
            <span className="text-xs text-slate-400 line-through">
              {formatRupiah(product.originalPrice)}
            </span>
          )}
        </div>

        <div className="mt-auto pt-3 flex flex-col gap-1.5">
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              disabled={outOfStock}
              onClick={handleAddToCart}
              className="inline-flex items-center justify-center gap-1 px-2 py-2 rounded-lg text-xs font-semibold border border-store-primary text-store-primary hover:bg-indigo-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
            >
              <ShoppingCart className="w-3.5 h-3.5" /> Add
            </button>
            <button
              type="button"
              disabled={outOfStock}
              onClick={handleBuyNow}
              className="inline-flex items-center justify-center gap-1 px-2 py-2 rounded-lg text-xs font-semibold bg-store-primary text-white hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed transition"
            >
              <Zap className="w-3.5 h-3.5" /> Buy Now
            </button>
          </div>
          <Link
            to={`/products/${product._id}`}
            className="inline-flex items-center justify-center gap-1 text-[11px] font-medium text-store-muted hover:text-store-primary py-0.5"
          >
            <Eye className="w-3 h-3" /> View Details
          </Link>
        </div>
      </div>
    </article>
  );
}
