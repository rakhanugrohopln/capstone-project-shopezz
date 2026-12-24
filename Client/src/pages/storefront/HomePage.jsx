import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Sparkles, ArrowRight, Tag, Flame, Clock } from 'lucide-react';
import { api } from '../../services/api.js';
import ProductCard from '../../components/products/ProductCard.jsx';
import SafeImage from '../../components/common/SafeImage.jsx';

function ProductSection({ title, subtitle, products, viewAllTo, icon: Icon }) {
  if (!products || products.length === 0) return null;
  return (
    <section className="max-w-7xl mx-auto px-4 mt-10">
      <div className="flex items-end justify-between gap-4 mb-4">
        <div>
          <div className="flex items-center gap-2">
            {Icon && <Icon className="w-5 h-5 text-store-primary" />}
            <h2 className="text-xl sm:text-2xl font-bold text-store-text tracking-tight">{title}</h2>
          </div>
          {subtitle && <p className="text-sm text-store-muted mt-0.5">{subtitle}</p>}
        </div>
        {viewAllTo && (
          <Link
            to={viewAllTo}
            className="inline-flex items-center gap-1 text-sm font-semibold text-store-primary hover:text-indigo-800 whitespace-nowrap"
          >
            View All <ArrowRight className="w-4 h-4" />
          </Link>
        )}
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {products.slice(0, 8).map((p) => (
          <ProductCard key={p._id} product={p} />
        ))}
      </div>
    </section>
  );
}

export default function HomePage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [slide, setSlide] = useState(0);

  useEffect(() => {
    document.title = 'ShopEZ: One-Stop Shop for Online Purchases';
    api
      .get('/homepage')
      .then((res) => setData(res.data?.data || null))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, []);

  const banners = data?.banners || [];

  useEffect(() => {
    if (banners.length <= 1) return;
    const t = setInterval(() => setSlide((s) => (s + 1) % banners.length), 6000);
    return () => clearInterval(t);
  }, [banners.length]);

  const activeBanner = banners[slide] || null;

  return (
    <div className="pb-6">
      {/* Subtle Official Title Strip */}
      <div className="bg-indigo-50 border-b border-indigo-100">
        <div className="max-w-7xl mx-auto px-4 py-1.5 flex items-center justify-between text-xs text-indigo-900">
          <span className="font-semibold">ShopEZ: One-Stop Shop for Online Purchases</span>
          <span className="hidden sm:inline text-indigo-700">No account needed &bull; Fast guest checkout</span>
        </div>
      </div>

      {/* Hero Promotional Banner Carousel */}
      <section className="max-w-7xl mx-auto px-4 pt-5">
        {loading ? (
          <div className="h-[260px] sm:h-[340px] lg:h-[380px] rounded-2xl skeleton" />
        ) : activeBanner ? (
          <div className="relative h-[280px] sm:h-[360px] lg:h-[400px] rounded-2xl overflow-hidden shadow-md bg-slate-900">
            <SafeImage
              src={activeBanner.image}
              alt={activeBanner.title}
              loading="eager"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div
              className={`absolute inset-0 ${
                activeBanner.textPosition === 'left'
                  ? 'bg-gradient-to-r from-slate-950/85 via-slate-950/55 to-transparent'
                  : 'bg-gradient-to-l from-indigo-950/85 via-indigo-950/50 to-transparent'
              }`}
            />
            <div
              className={`relative h-full max-w-7xl mx-auto px-6 sm:px-12 flex flex-col justify-center ${
                activeBanner.textPosition === 'left' ? 'items-start text-left' : 'items-end text-right'
              }`}
            >
              <div className="max-w-lg text-white">
                {activeBanner.badgeText && (
                  <span className="inline-block px-3 py-1 rounded-full bg-amber-400 text-slate-950 text-[11px] font-extrabold tracking-wider mb-3">
                    {activeBanner.badgeText}
                  </span>
                )}
                <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight drop-shadow">
                  {activeBanner.title}
                </h1>
                {activeBanner.subtitle && (
                  <p className="mt-2 text-lg sm:text-xl font-semibold text-amber-200">
                    {activeBanner.subtitle}
                  </p>
                )}
                {activeBanner.description && (
                  <p className="mt-2 text-xs sm:text-sm text-slate-100/90 leading-relaxed">
                    {activeBanner.description}
                  </p>
                )}
                <Link
                  to={activeBanner.destinationLink || '/products'}
                  className="mt-5 inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white text-store-primary font-bold text-sm hover:bg-amber-300 hover:text-slate-950 transition shadow-lg"
                >
                  {activeBanner.buttonText || 'Shop Now'} <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            {banners.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => setSlide((s) => (s - 1 + banners.length) % banners.length)}
                  aria-label="Previous banner"
                  className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/40 hover:bg-black/65 text-white flex items-center justify-center"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setSlide((s) => (s + 1) % banners.length)}
                  aria-label="Next banner"
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/40 hover:bg-black/65 text-white flex items-center justify-center"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-2">
                  {banners.map((b, i) => (
                    <button
                      key={b._id || i}
                      type="button"
                      onClick={() => setSlide(i)}
                      aria-label={`Show banner ${i + 1}`}
                      className={`h-2 rounded-full transition-all ${
                        i === slide ? 'w-7 bg-amber-400' : 'w-2 bg-white/60'
                      }`}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        ) : null}
      </section>

      {/* Product Categories Grid */}
      <section className="max-w-7xl mx-auto px-4 mt-10">
        <div className="flex items-end justify-between gap-4 mb-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-store-text tracking-tight">
              Shop by Category
            </h2>
            <p className="text-sm text-store-muted mt-0.5">Browse curated collections across all 12 departments</p>
          </div>
          <Link to="/categories" className="text-sm font-semibold text-store-primary hover:underline flex items-center gap-1">
            All Categories <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-44 rounded-xl skeleton" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5">
            {(data?.categories || []).map((cat) => (
              <Link
                key={cat._id}
                to={`/products?category=${cat.slug}`}
                className="group bg-white rounded-xl border border-slate-200 overflow-hidden shadow-card hover:shadow-card-hover hover:border-indigo-300 transition flex flex-col"
              >
                <div className="aspect-square bg-slate-50 overflow-hidden">
                  <SafeImage
                    src={cat.image}
                    alt={cat.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
                <div className="p-2.5 text-center">
                  <p className="text-xs font-semibold text-store-text group-hover:text-store-primary line-clamp-1">
                    {cat.name}
                  </p>
                  <p className="text-[10px] text-store-muted mt-0.5">{cat.productCount} items</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {loading ? (
        <section className="max-w-7xl mx-auto px-4 mt-10 grid grid-cols-2 md:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-80 rounded-xl skeleton" />
          ))}
        </section>
      ) : (
        <>
          <ProductSection
            title="Recommended for You"
            subtitle="Curated gift-ready picks and top value finds tailored to your browsing"
            products={data?.recommended}
            viewAllTo="/products?recommended=true"
            icon={Sparkles}
          />
          <ProductSection
            title="Today's Deals"
            subtitle="Limited-time savings calculated automatically at checkout"
            products={data?.deals}
            viewAllTo="/products?deals=true"
            icon={Tag}
          />
          <ProductSection
            title="Featured Products"
            subtitle="Handpicked highlights across technology, accessories, and lifestyle"
            products={data?.featured}
            viewAllTo="/products?featured=true"
            icon={Flame}
          />
          <ProductSection
            title="Best-Selling Products"
            subtitle="Popular selections ordered frequently by ShopEZ shoppers"
            products={data?.bestSellers}
            viewAllTo="/products?sort=best_selling"
          />
          <ProductSection
            title="New Arrivals"
            subtitle="Fresh additions just listed in our MongoDB catalog"
            products={data?.newArrivals}
            viewAllTo="/products?sort=newest"
          />
          {data?.recentlyViewed?.length > 0 && (
            <ProductSection
              title="Recently Viewed"
              subtitle="Continue exploring items you checked out earlier"
              products={data.recentlyViewed}
              icon={Clock}
            />
          )}
        </>
      )}
    </div>
  );
}
