import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShoppingCart, Trash2 } from 'lucide-react';
import { useStore } from '../../context/StoreContext.jsx';
import SafeImage from '../../components/common/SafeImage.jsx';
import { formatRupiah } from '../../utils/format.js';

export default function WishlistPage() {
  const { wishlistItems, toggleWishlist, addToCart, refreshWishlist } = useStore();

  useEffect(() => {
    document.title = 'Wishlist — ShopEZ: One-Stop Shop for Online Purchases';
    refreshWishlist();
  }, [refreshWishlist]);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <h1 className="text-2xl sm:text-3xl font-extrabold text-store-text tracking-tight mb-6">
        Saved Wishlist ({wishlistItems.length})
      </h1>

      {wishlistItems.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-card">
          <Heart className="w-12 h-12 mx-auto text-slate-300" />
          <h2 className="mt-4 text-lg font-bold text-store-text">No saved favorites yet</h2>
          <p className="text-sm text-store-muted mt-1">
            Tap the heart icon on any product to keep track of items you love.
          </p>
          <Link to="/products" className="mt-5 inline-block px-6 py-2.5 rounded-xl bg-store-primary text-white text-sm font-bold">
            Explore Catalog
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {wishlistItems.map(({ product }) => (
            <div key={product._id} className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-card flex flex-col">
              <Link to={`/products/${product._id}`} className="aspect-square bg-slate-50 overflow-hidden">
                <SafeImage src={product.mainImg} alt={product.name} className="w-full h-full object-cover" />
              </Link>
              <div className="p-4 flex flex-col flex-1">
                <p className="text-[11px] font-semibold uppercase text-store-muted">{product.brand}</p>
                <Link to={`/products/${product._id}`} className="text-sm font-bold text-store-text hover:text-store-primary line-clamp-2 mt-0.5">
                  {product.name}
                </Link>
                <p className="text-base font-extrabold text-store-primary mt-2">{formatRupiah(product.finalPrice)}</p>
                <p className={`text-xs font-medium mt-1 ${product.stock > 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                  {product.stock > 0 ? `In Stock (${product.stock})` : 'Out of Stock'}
                </p>
                <div className="mt-auto pt-3 flex gap-2">
                  <button
                    type="button"
                    disabled={product.stock <= 0}
                    onClick={async () => {
                      const r = await addToCart({
                        productId: product._id,
                        quantity: 1,
                        selectedSize: product.sizes?.[0] || '',
                        selectedColor: product.colors?.[0] || '',
                      });
                      if (r.ok) toggleWishlist(product._id);
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-1 py-2 rounded-lg bg-store-primary text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-40"
                  >
                    <ShoppingCart className="w-3.5 h-3.5" /> Move to Cart
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleWishlist(product._id)}
                    className="p-2 rounded-lg border border-slate-200 text-rose-600 hover:bg-rose-50"
                    aria-label="Remove from wishlist"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
