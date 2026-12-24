import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ShoppingCart,
  Zap,
  Heart,
  ArrowLeftRight,
  Minus,
  Plus,
  CheckCircle2,
  ShieldCheck,
  Truck,
  Star,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api, extractErrorMessage } from '../../services/api.js';
import { useStore } from '../../context/StoreContext.jsx';
import SafeImage from '../../components/common/SafeImage.jsx';
import RatingStars from '../../components/common/RatingStars.jsx';
import ProductCard from '../../components/products/ProductCard.jsx';
import { formatRupiah, formatDate } from '../../utils/format.js';

export default function ProductDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart, toggleWishlist, isInWishlist, addToCompare } = useStore();

  const [product, setProduct] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [related, setRelated] = useState([]);
  const [recommended, setRecommended] = useState([]);
  const [reviewEligibility, setReviewEligibility] = useState({ canReview: false, orderNumber: null });
  const [loading, setLoading] = useState(true);

  const [activeImage, setActiveImage] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [quantity, setQuantity] = useState(1);

  // Verified review form state
  const [reviewForm, setReviewForm] = useState({ rating: 5, title: '', comment: '' });
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadProduct = async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/products/${id}`);
      const p = data.product;
      setProduct(p);
      setReviews(data.reviews || []);
      setRelated(data.relatedProducts || []);
      setRecommended(data.recommendedProducts || []);
      setReviewEligibility(data.reviewEligibility || { canReview: false, orderNumber: null });
      setActiveImage(p.mainImg || p.images?.[0]?.url || '');
      setSelectedSize(p.sizes?.[0] || '');
      setSelectedColor(p.colors?.[0] || '');
      setQuantity(1);
      document.title = `${p.name} — ShopEZ: One-Stop Shop for Online Purchases`;
    } catch {
      setProduct(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProduct();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8 grid md:grid-cols-2 gap-8">
        <div className="aspect-square rounded-2xl skeleton" />
        <div className="space-y-4">
          <div className="h-6 w-1/3 rounded skeleton" />
          <div className="h-10 w-3/4 rounded skeleton" />
          <div className="h-24 w-full rounded skeleton" />
          <div className="h-12 w-full rounded skeleton" />
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-store-text">Product not found</h1>
        <p className="text-sm text-store-muted mt-2">This item may have been removed or archived.</p>
        <Link
          to="/products"
          className="mt-5 inline-block px-5 py-2.5 rounded-lg bg-store-primary text-white text-sm font-semibold"
        >
          Browse All Products
        </Link>
      </div>
    );
  }

  const gallery = Array.from(
    new Set([product.mainImg, ...(product.carousel || []), ...(product.images || []).map((i) => i.url)].filter(Boolean))
  );
  const outOfStock = product.stock <= 0;
  const wished = isInWishlist(product._id);

  const handleAdd = async () => {
    await addToCart({
      productId: product._id,
      quantity,
      selectedSize,
      selectedColor,
    });
  };

  const handleBuyNow = async () => {
    const res = await addToCart({
      productId: product._id,
      quantity,
      selectedSize,
      selectedColor,
      silent: true,
    });
    if (res.ok) navigate('/checkout');
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    setSubmittingReview(true);
    try {
      await api.post('/reviews', {
        orderNumber: reviewEligibility.orderNumber,
        productId: product._id,
        rating: Number(reviewForm.rating),
        title: reviewForm.title,
        comment: reviewForm.comment,
      });
      toast.success('Thank you! Your verified review has been published.');
      setReviewForm({ rating: 5, title: '', comment: '' });
      await loadProduct();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not submit review.'));
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      <nav className="text-xs text-store-muted mb-5">
        <Link to="/" className="hover:text-store-primary">Home</Link> /{' '}
        <Link to={`/products?category=${encodeURIComponent(product.categoryName)}`} className="hover:text-store-primary">
          {product.categoryName}
        </Link>
        {product.subcategory && (
          <>
            {' '}/{' '}
            <Link
              to={`/products?category=${encodeURIComponent(product.categoryName)}&subcategory=${encodeURIComponent(product.subcategory)}`}
              className="hover:text-store-primary"
            >
              {product.subcategory}
            </Link>
          </>
        )}{' '}
        / <span className="text-store-text font-medium">{product.name}</span>
      </nav>

      {/* Main Product Section */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-8 shadow-card grid lg:grid-cols-12 gap-8">
        {/* Image Gallery with hover zoom */}
        <div className="lg:col-span-5">
          <div className="group relative aspect-square rounded-xl overflow-hidden bg-slate-50 border border-slate-200">
            <SafeImage
              src={activeImage}
              alt={product.name}
              loading="eager"
              className="w-full h-full object-cover group-hover:scale-125 transition-transform duration-500 cursor-zoom-in"
            />
            {product.discountPercentage > 0 && (
              <span className="absolute top-3 left-3 bg-red-600 text-white text-xs font-bold px-2.5 py-1 rounded-md shadow">
                {product.discountPercentage}% OFF
              </span>
            )}
          </div>
          {gallery.length > 1 && (
            <div className="mt-3 flex gap-2 overflow-x-auto">
              {gallery.map((url) => (
                <button
                  key={url}
                  type="button"
                  onClick={() => setActiveImage(url)}
                  className={`w-16 h-16 rounded-lg overflow-hidden border-2 shrink-0 ${
                    activeImage === url ? 'border-store-primary' : 'border-slate-200'
                  }`}
                >
                  <SafeImage src={url} alt={product.name} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Info */}
        <div className="lg:col-span-7 flex flex-col">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-store-primary">{product.brand}</span>
            <span className="text-xs text-store-muted">SKU: {product.sku}</span>
          </div>

          <h1 className="mt-1.5 text-2xl sm:text-3xl font-extrabold text-store-text tracking-tight">
            {product.name}
          </h1>

          <div className="mt-2.5 flex items-center flex-wrap gap-4">
            <RatingStars rating={product.rating} reviewCount={product.reviewCount} size="md" />
            <span className="text-xs font-medium text-store-muted">
              {product.soldCount > 0 ? `${product.soldCount} sold` : 'New listing'}
            </span>
          </div>

          {/* Pricing Block */}
          <div className="mt-5 p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-baseline flex-wrap gap-3">
            <span className="text-3xl font-extrabold text-store-text">
              {formatRupiah(product.finalPrice)}
            </span>
            {product.discountPercentage > 0 && (
              <>
                <span className="text-base text-slate-400 line-through">
                  {formatRupiah(product.originalPrice)}
                </span>
                <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-700 text-xs font-bold">
                  Save {formatRupiah(product.originalPrice - product.finalPrice)} ({product.discountPercentage}%)
                </span>
              </>
            )}
          </div>

          <p className="mt-4 text-sm text-slate-700 leading-relaxed">{product.description}</p>

          {/* Stock Status */}
          <div className="mt-4 text-sm font-semibold">
            {outOfStock ? (
              <span className="text-red-600">Out of stock</span>
            ) : (
              <span className="text-emerald-700 inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                In Stock ({product.stock} available)
              </span>
            )}
          </div>

          {/* Size Selection */}
          {product.sizes?.length > 0 && (
            <div className="mt-5">
              <p className="text-xs font-bold uppercase tracking-wider text-store-muted mb-2">
                Size / Variant
              </p>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setSelectedSize(size)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition ${
                      selectedSize === size
                        ? 'border-store-primary bg-indigo-50 text-store-primary'
                        : 'border-slate-300 text-slate-700 hover:border-slate-400'
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Color Selection */}
          {product.colors?.length > 0 && (
            <div className="mt-4">
              <p className="text-xs font-bold uppercase tracking-wider text-store-muted mb-2">Color</p>
              <div className="flex flex-wrap gap-2">
                {product.colors.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setSelectedColor(color)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition ${
                      selectedColor === color
                        ? 'border-store-primary bg-indigo-50 text-store-primary'
                        : 'border-slate-300 text-slate-700 hover:border-slate-400'
                    }`}
                  >
                    {color}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Quantity & Actions */}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center border border-slate-300 rounded-lg bg-white">
              <button
                type="button"
                disabled={outOfStock || quantity <= 1}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="p-2.5 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                aria-label="Decrease quantity"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-10 text-center text-sm font-bold">{quantity}</span>
              <button
                type="button"
                disabled={outOfStock || quantity >= product.stock}
                onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                className="p-2.5 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                aria-label="Increase quantity"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={outOfStock}
              onClick={handleAdd}
              className="flex-1 min-w-[150px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border-2 border-store-primary text-store-primary font-bold text-sm hover:bg-indigo-50 disabled:opacity-40 transition"
            >
              <ShoppingCart className="w-4 h-4" /> Add to Cart
            </button>
            <button
              type="button"
              disabled={outOfStock}
              onClick={handleBuyNow}
              className="flex-1 min-w-[150px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-store-primary text-white font-bold text-sm hover:bg-indigo-700 disabled:opacity-40 transition"
            >
              <Zap className="w-4 h-4" /> Buy Now
            </button>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-600">
            <button
              type="button"
              onClick={() => toggleWishlist(product._id)}
              className="inline-flex items-center gap-1.5 hover:text-rose-600"
            >
              <Heart className={`w-4 h-4 ${wished ? 'fill-rose-500 text-rose-500' : ''}`} />
              {wished ? 'Saved in Wishlist' : 'Add to Wishlist'}
            </button>
            <button
              type="button"
              onClick={() => addToCompare(product._id)}
              className="inline-flex items-center gap-1.5 hover:text-store-primary"
            >
              <ArrowLeftRight className="w-4 h-4" /> Compare Product
            </button>
          </div>

          <div className="mt-6 pt-5 border-t border-slate-200 grid sm:grid-cols-2 gap-3 text-xs text-store-muted">
            <div className="flex items-center gap-2">
              <Truck className="w-4 h-4 text-store-primary" /> Free standard delivery over Rp 500,000
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" /> Verified reviews &amp; order tracking included
            </div>
          </div>
        </div>
      </div>

      {/* Specifications Table */}
      {product.specifications?.length > 0 && (
        <section className="mt-8 bg-white rounded-2xl border border-slate-200 p-6 shadow-card">
          <h2 className="text-lg font-bold text-store-text mb-4">Technical Specifications</h2>
          <div className="grid md:grid-cols-2 gap-x-8 gap-y-2">
            {product.specifications.map((spec) => (
              <div
                key={spec.key}
                className="flex items-center justify-between gap-4 py-2.5 border-b border-slate-100 text-sm"
              >
                <span className="text-store-muted font-medium">{spec.key}</span>
                <span className="text-store-text font-semibold text-right">{spec.value}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Customer Reviews */}
      <section className="mt-8 bg-white rounded-2xl border border-slate-200 p-6 shadow-card">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="text-lg font-bold text-store-text">Customer Reviews</h2>
            <div className="mt-1">
              <RatingStars rating={product.rating} reviewCount={product.reviewCount} size="md" />
            </div>
          </div>
          {!reviewEligibility.canReview && (
            <p className="text-xs text-store-muted">
              Verified reviews can be submitted from <Link to="/my-orders" className="text-store-primary underline">My Orders</Link> after delivery.
            </p>
          )}
        </div>

        {reviewEligibility.canReview && (
          <form onSubmit={handleReviewSubmit} className="mb-6 p-4 rounded-xl bg-indigo-50/70 border border-indigo-200 space-y-3">
            <p className="text-sm font-bold text-store-text">
              Write a Verified Review (Order {reviewEligibility.orderNumber})
            </p>
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-slate-700">Your Rating:</span>
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setReviewForm((f) => ({ ...f, rating: star }))}
                  aria-label={`Rate ${star} stars`}
                >
                  <Star
                    className={`w-5 h-5 ${
                      star <= reviewForm.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                    }`}
                  />
                </button>
              ))}
            </div>
            <input
              required
              minLength={3}
              value={reviewForm.title}
              onChange={(e) => setReviewForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="Summary title (e.g., Stunning birthday gift quality)"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
            />
            <textarea
              required
              minLength={10}
              rows={3}
              value={reviewForm.comment}
              onChange={(e) => setReviewForm((f) => ({ ...f, comment: e.target.value }))}
              placeholder="Share your experience with this product..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
            />
            <button
              type="submit"
              disabled={submittingReview}
              className="px-5 py-2 rounded-lg bg-store-primary text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-50"
            >
              {submittingReview ? 'Submitting...' : 'Submit Verified Review'}
            </button>
          </form>
        )}

        {reviews.length === 0 ? (
          <p className="text-sm text-store-muted py-6 text-center bg-slate-50 rounded-xl">
            No customer reviews yet for this product. Reviews appear here once delivered orders are rated.
          </p>
        ) : (
          <div className="space-y-4">
            {reviews.map((r) => (
              <article key={r._id} className="p-4 rounded-xl border border-slate-200">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-store-text">{r.customerName}</span>
                    {r.verifiedPurchase && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                        <CheckCircle2 className="w-3 h-3" /> Verified Purchase
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-store-muted">{formatDate(r.createdAt)}</span>
                </div>
                <div className="mt-1.5">
                  <RatingStars rating={r.rating} reviewCount={1} showText={false} />
                </div>
                <h3 className="mt-2 text-sm font-semibold text-store-text">{r.title}</h3>
                <p className="mt-1 text-sm text-slate-600 leading-relaxed">{r.comment}</p>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Related & Recommended */}
      {related.length > 0 && (
        <section className="mt-10">
          <h2 className="text-xl font-bold text-store-text mb-4">Related Products</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {related.map((p) => <ProductCard key={p._id} product={p} />)}
          </div>
        </section>
      )}
      {recommended.length > 0 && (
        <section className="mt-10">
          <h2 className="text-xl font-bold text-store-text mb-4">Recommended for You</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {recommended.slice(0, 4).map((p) => <ProductCard key={p._id} product={p} />)}
          </div>
        </section>
      )}
    </div>
  );
}
