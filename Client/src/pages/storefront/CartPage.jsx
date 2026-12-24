import React, { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Minus, Plus, Trash2, Bookmark, ShoppingBag, ArrowRight, AlertTriangle } from 'lucide-react';
import { useStore } from '../../context/StoreContext.jsx';
import SafeImage from '../../components/common/SafeImage.jsx';
import { formatRupiah } from '../../utils/format.js';

export default function CartPage() {
  const navigate = useNavigate();
  const { cart, updateCartItem, removeCartItem, refreshCart } = useStore();

  useEffect(() => {
    document.title = 'Shopping Cart — ShopEZ: One-Stop Shop for Online Purchases';
    refreshCart();
  }, [refreshCart]);

  const items = cart.items || [];
  const saved = cart.savedForLater || [];
  const s = cart.summary || {};

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <h1 className="text-2xl sm:text-3xl font-extrabold text-store-text tracking-tight mb-6">
        Shopping Cart ({s.itemCount || 0})
      </h1>

      {items.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-card">
          <ShoppingBag className="w-12 h-12 mx-auto text-slate-300" />
          <h2 className="mt-4 text-xl font-bold text-store-text">Your shopping cart is empty</h2>
          <p className="mt-1 text-sm text-store-muted">
            Discover electronics, fashion accessories, footwear, sports gear, and gift ideas.
          </p>
          <Link
            to="/products"
            className="mt-5 inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-store-primary text-white text-sm font-bold hover:bg-indigo-700"
          >
            Continue Shopping <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Left Section: Cart Items */}
          <div className="lg:col-span-8 space-y-4">
            {items.map((item) => (
              <div
                key={item._id}
                className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-card flex gap-4"
              >
                <Link
                  to={`/products/${item.productId}`}
                  className="w-24 h-24 sm:w-28 sm:h-28 rounded-xl overflow-hidden bg-slate-50 border border-slate-200 shrink-0"
                >
                  <SafeImage src={item.image} alt={item.name} className="w-full h-full object-cover" />
                </Link>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-store-muted">{item.brand}</p>
                      <Link
                        to={`/products/${item.productId}`}
                        className="text-base font-bold text-store-text hover:text-store-primary"
                      >
                        {item.name}
                      </Link>
                    </div>
                    <p className="text-base font-extrabold text-store-text whitespace-nowrap">
                      {formatRupiah(item.lineTotal)}
                    </p>
                  </div>

                  <div className="mt-1 flex flex-wrap gap-3 text-xs text-store-muted">
                    {item.selectedSize && <span>Size: <strong className="text-slate-700">{item.selectedSize}</strong></span>}
                    {item.selectedColor && <span>Color: <strong className="text-slate-700">{item.selectedColor}</strong></span>}
                    <span>
                      Unit: <strong className="text-slate-700">{formatRupiah(item.unitPrice)}</strong>
                      {item.discountPercentage > 0 && (
                        <span className="ml-1 text-emerald-600 font-semibold">({item.discountPercentage}% off)</span>
                      )}
                    </span>
                  </div>

                  {item.exceedsStock && (
                    <p className="mt-2 text-xs text-red-600 font-semibold flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5" /> Only {item.stock} available in stock. Please adjust quantity.
                    </p>
                  )}

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="inline-flex items-center border border-slate-300 rounded-lg">
                      <button
                        type="button"
                        disabled={item.quantity <= 1}
                        onClick={() => updateCartItem(item._id, { quantity: item.quantity - 1 })}
                        aria-label="Decrease quantity"
                        className="p-1.5 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-9 text-center text-xs font-bold">{item.quantity}</span>
                      <button
                        type="button"
                        disabled={item.quantity >= item.stock}
                        onClick={() => updateCartItem(item._id, { quantity: item.quantity + 1 })}
                        aria-label="Increase quantity"
                        className="p-1.5 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center gap-4 text-xs font-semibold">
                      <button
                        type="button"
                        onClick={() => updateCartItem(item._id, { savedForLater: true })}
                        className="inline-flex items-center gap-1 text-slate-600 hover:text-store-primary"
                      >
                        <Bookmark className="w-3.5 h-3.5" /> Save for later
                      </button>
                      <button
                        type="button"
                        onClick={() => removeCartItem(item._id)}
                        className="inline-flex items-center gap-1 text-rose-600 hover:text-rose-700"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Remove
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Right Section: Price Details */}
          <aside className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-6 shadow-card sticky top-28">
            <h2 className="text-lg font-bold text-store-text pb-3 border-b border-slate-200">
              Price Details
            </h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between">
                <dt className="text-store-muted">Total Product Value</dt>
                <dd className="font-semibold text-store-text">{formatRupiah(s.totalProductValue)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-store-muted">Total Discount</dt>
                <dd className="font-semibold text-emerald-600">- {formatRupiah(s.totalDiscount)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-store-muted">Delivery Charges (Standard)</dt>
                <dd className="font-semibold text-store-text">
                  {s.standardDeliveryCost === 0 ? (
                    <span className="text-emerald-600">Free</span>
                  ) : (
                    formatRupiah(s.standardDeliveryCost)
                  )}
                </dd>
              </div>
              <div className="pt-3 border-t border-slate-200 flex justify-between text-base">
                <dt className="font-bold text-store-text">Grand Total</dt>
                <dd className="font-extrabold text-store-primary">{formatRupiah(s.grandTotal)}</dd>
              </div>
            </dl>

            {s.totalSavings > 0 && (
              <p className="mt-3 px-3 py-2 rounded-lg bg-emerald-50 text-emerald-800 text-xs font-semibold">
                You save {formatRupiah(s.totalSavings)} on this order!
              </p>
            )}

            <button
              type="button"
              disabled={items.some((it) => it.exceedsStock)}
              onClick={() => navigate('/checkout')}
              className="mt-5 w-full py-3 rounded-xl bg-store-primary text-white font-bold text-sm hover:bg-indigo-700 disabled:opacity-50 transition"
            >
              Proceed to Checkout
            </button>

            <Link
              to="/products"
              className="mt-3 block text-center text-xs font-semibold text-store-primary hover:underline"
            >
              Continue Shopping
            </Link>
            <p className="mt-4 text-[11px] text-store-muted leading-relaxed">
              Final prices, inventory, and optional promo codes are verified directly against MongoDB when placing your order.
            </p>
          </aside>
        </div>
      )}

      {/* Saved for Later */}
      {saved.length > 0 && (
        <section className="mt-10">
          <h2 className="text-lg font-bold text-store-text mb-3">Saved for Later ({saved.length})</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {saved.map((item) => (
              <div key={item._id} className="bg-white rounded-xl border border-slate-200 p-3 flex flex-col gap-2">
                <div className="flex gap-3">
                  <SafeImage src={item.image} alt={item.name} className="w-16 h-16 rounded-lg object-cover bg-slate-50" />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-store-text line-clamp-2">{item.name}</p>
                    <p className="text-xs font-semibold text-store-primary mt-1">{formatRupiah(item.unitPrice)}</p>
                  </div>
                </div>
                <div className="flex gap-2 mt-1">
                  <button
                    type="button"
                    onClick={() => updateCartItem(item._id, { savedForLater: false })}
                    className="flex-1 py-1.5 rounded-lg border border-store-primary text-store-primary text-xs font-semibold hover:bg-indigo-50"
                  >
                    Move to Cart
                  </button>
                  <button
                    type="button"
                    onClick={() => removeCartItem(item._id)}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-rose-600 text-xs hover:bg-rose-50"
                    aria-label="Remove saved item"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
