import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { SlidersHorizontal, X, Search, Sparkles } from 'lucide-react';
import { api } from '../../services/api.js';
import { useStore } from '../../context/StoreContext.jsx';
import ProductCard from '../../components/products/ProductCard.jsx';
import Pagination from '../../components/common/Pagination.jsx';

export default function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { categories } = useStore();
  const [products, setProducts] = useState([]);
  const [recommended, setRecommended] = useState([]);
  const [facets, setFacets] = useState({ brands: [], sizes: [], colors: [], priceRange: { min: 0, max: 0 } });
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const queryObj = {
    q: searchParams.get('q') || '',
    category: searchParams.get('category') || '',
    subcategory: searchParams.get('subcategory') || '',
    brand: searchParams.get('brand') || '',
    minPrice: searchParams.get('minPrice') || '',
    maxPrice: searchParams.get('maxPrice') || '',
    minDiscount: searchParams.get('minDiscount') || '',
    minRating: searchParams.get('minRating') || '',
    availability: searchParams.get('availability') || '',
    gender: searchParams.get('gender') || '',
    size: searchParams.get('size') || '',
    color: searchParams.get('color') || '',
    deals: searchParams.get('deals') || '',
    featured: searchParams.get('featured') || '',
    recommended: searchParams.get('recommended') || '',
    sort: searchParams.get('sort') || 'popular',
    page: searchParams.get('page') || '1',
  };

  const [localSearch, setLocalSearch] = useState(queryObj.q);
  const [minPriceInput, setMinPriceInput] = useState(queryObj.minPrice);
  const [maxPriceInput, setMaxPriceInput] = useState(queryObj.maxPrice);

  useEffect(() => {
    setLocalSearch(queryObj.q);
    setMinPriceInput(queryObj.minPrice);
    setMaxPriceInput(queryObj.maxPrice);
  }, [queryObj.q, queryObj.minPrice, queryObj.maxPrice]);

  const updateParam = useCallback(
    (patch) => {
      const next = new URLSearchParams(searchParams);
      for (const [k, v] of Object.entries(patch)) {
        if (v === '' || v === null || v === undefined) next.delete(k);
        else next.set(k, String(v));
      }
      if (!('page' in patch)) next.set('page', '1');
      setSearchParams(next);
    },
    [searchParams, setSearchParams]
  );

  const clearAll = () => {
    setSearchParams({});
  };

  useEffect(() => {
    document.title = 'All Products — ShopEZ: One-Stop Shop for Online Purchases';
    const params = Object.fromEntries(searchParams.entries());
    setLoading(true);
    api
      .get('/products', { params: { ...params, limit: 12 } })
      .then((res) => {
        setProducts(res.data?.products || []);
        setPagination(res.data?.pagination || { page: 1, total: 0, totalPages: 1 });
        if (res.data?.facets) setFacets(res.data.facets);
      })
      .catch(() => {
        setProducts([]);
      })
      .finally(() => setLoading(false));
  }, [searchParams]);

  // Fetch transparent rule-based "Recommended for You" strip matching current category/subcategory/budget
  useEffect(() => {
    api
      .get('/recommendations', {
        params: {
          category: queryObj.category || undefined,
          subcategory: queryObj.subcategory || undefined,
          maxPrice: queryObj.maxPrice || undefined,
          limit: 4,
        },
      })
      .then((res) => setRecommended(res.data?.products || []))
      .catch(() => setRecommended([]));
  }, [queryObj.category, queryObj.subcategory, queryObj.maxPrice]);

  const activeCategoryObj = categories.find(
    (c) => c.slug === queryObj.category || c.name.toLowerCase() === queryObj.category.toLowerCase()
  );

  const hasFilters = Object.entries(queryObj).some(([k, v]) => k !== 'sort' && k !== 'page' && Boolean(v));

  const filterPanel = (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold text-store-text">Filters</h2>
        {hasFilters && (
          <button
            type="button"
            onClick={clearAll}
            className="text-xs font-semibold text-store-primary hover:underline"
          >
            Clear All Filters
          </button>
        )}
      </div>

      {/* Sort By */}
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-store-muted mb-2">
          Sort By
        </label>
        <div className="space-y-1.5 text-sm">
          {[
            ['popular', 'Popularity'],
            ['price_asc', 'Price: Low to High'],
            ['price_desc', 'Price: High to Low'],
            ['newest', 'Newest First'],
            ['rating', 'Highest Rated'],
            ['discount', 'Highest Discount'],
            ['best_selling', 'Best Selling'],
          ].map(([val, label]) => (
            <label key={val} className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="sortBy"
                checked={queryObj.sort === val}
                onChange={() => updateParam({ sort: val })}
                className="text-store-primary focus:ring-store-primary"
              />
              <span className="text-slate-700 text-xs sm:text-sm">{label}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Categories */}
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-store-muted mb-2">
          Category
        </label>
        <select
          value={queryObj.category}
          onChange={(e) => updateParam({ category: e.target.value, subcategory: '' })}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:ring-2 focus:ring-store-primary focus:outline-none"
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c._id} value={c.slug}>{c.name}</option>
          ))}
        </select>
      </div>

      {/* Subcategories */}
      {activeCategoryObj?.subcategories?.length > 0 && (
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-store-muted mb-2">
            Subcategory
          </label>
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => updateParam({ subcategory: '' })}
              className={`block w-full text-left px-2.5 py-1.5 rounded-md text-xs font-medium ${
                !queryObj.subcategory ? 'bg-indigo-50 text-store-primary font-semibold' : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              All {activeCategoryObj.name}
            </button>
            {activeCategoryObj.subcategories.map((sub) => (
              <button
                key={sub.slug}
                type="button"
                onClick={() => updateParam({ subcategory: sub.name })}
                className={`block w-full text-left px-2.5 py-1.5 rounded-md text-xs font-medium ${
                  queryObj.subcategory.toLowerCase() === sub.name.toLowerCase()
                    ? 'bg-indigo-50 text-store-primary font-semibold'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                {sub.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Price Range */}
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-store-muted mb-2">
          Price Range (IDR)
        </label>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min="0"
            placeholder="Min Rp"
            value={minPriceInput}
            onChange={(e) => setMinPriceInput(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:ring-2 focus:ring-store-primary focus:outline-none"
          />
          <input
            type="number"
            min="0"
            placeholder="Max Rp"
            value={maxPriceInput}
            onChange={(e) => setMaxPriceInput(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:ring-2 focus:ring-store-primary focus:outline-none"
          />
        </div>
        <button
          type="button"
          onClick={() => updateParam({ minPrice: minPriceInput, maxPrice: maxPriceInput })}
          className="mt-2 w-full py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
        >
          Apply Price
        </button>
      </div>

      {/* Brand */}
      {facets.brands.length > 0 && (
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-store-muted mb-2">
            Brand
          </label>
          <select
            value={queryObj.brand}
            onChange={(e) => updateParam({ brand: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            <option value="">All Brands</option>
            {facets.brands.map((b) => (
              <option key={b} value={b}>{b}</option>
            ))}
          </select>
        </div>
      )}

      {/* Gender */}
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-store-muted mb-2">
          Gender
        </label>
        <div className="space-y-1.5 text-sm">
          {['', 'Men', 'Women', 'Unisex'].map((g) => (
            <label key={g || 'all'} className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="gender"
                checked={queryObj.gender === g}
                onChange={() => updateParam({ gender: g })}
              />
              <span className="text-xs sm:text-sm text-slate-700">{g || 'All'}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Discount */}
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-store-muted mb-2">
          Discount
        </label>
        <select
          value={queryObj.minDiscount}
          onChange={(e) => updateParam({ minDiscount: e.target.value })}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
        >
          <option value="">Any Discount</option>
          <option value="10">10% or more</option>
          <option value="15">15% or more</option>
          <option value="20">20% or more</option>
          <option value="25">25% or more</option>
        </select>
      </div>

      {/* Rating */}
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-store-muted mb-2">
          Customer Rating
        </label>
        <select
          value={queryObj.minRating}
          onChange={(e) => updateParam({ minRating: e.target.value })}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
        >
          <option value="">Any Rating</option>
          <option value="4">4 Stars &amp; Up</option>
          <option value="3">3 Stars &amp; Up</option>
        </select>
      </div>

      {/* Availability */}
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-store-muted mb-2">
          Availability
        </label>
        <select
          value={queryObj.availability}
          onChange={(e) => updateParam({ availability: e.target.value })}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
        >
          <option value="">All Items</option>
          <option value="in_stock">In Stock Only</option>
          <option value="out_of_stock">Out of Stock</option>
        </select>
      </div>

      {/* Size & Color */}
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="block text-[11px] font-bold uppercase text-store-muted mb-1">Size</label>
          <select
            value={queryObj.size}
            onChange={(e) => updateParam({ size: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs bg-white"
          >
            <option value="">Any</option>
            {facets.sizes.slice(0, 20).map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[11px] font-bold uppercase text-store-muted mb-1">Color</label>
          <select
            value={queryObj.color}
            onChange={(e) => updateParam({ color: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs bg-white"
          >
            <option value="">Any</option>
            {facets.colors.slice(0, 20).map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      {/* Breadcrumb + Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <nav className="text-xs text-store-muted mb-1">
            <Link to="/" className="hover:text-store-primary">Home</Link> /{' '}
            <span className="text-store-text font-medium">
              {activeCategoryObj?.name || (queryObj.deals ? "Today's Deals" : 'All Products')}
            </span>
            {queryObj.subcategory && <span> / {queryObj.subcategory}</span>}
          </nav>
          <h1 className="text-2xl font-extrabold text-store-text tracking-tight">
            {queryObj.subcategory || activeCategoryObj?.name || (queryObj.deals ? "Today's Deals" : 'All Products')}
          </h1>
          <p className="text-xs text-store-muted mt-0.5">
            {loading ? 'Loading products...' : `${pagination.total} product(s) found`}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              updateParam({ q: localSearch.trim() });
            }}
            className="relative flex-1 md:w-72"
          >
            <input
              type="search"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Filter results by keyword..."
              className="w-full h-10 pl-3.5 pr-10 rounded-lg border border-slate-300 bg-white text-sm focus:ring-2 focus:ring-store-primary focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Search within results"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 hover:text-store-primary"
            >
              <Search className="w-4 h-4" />
            </button>
          </form>
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="lg:hidden inline-flex items-center gap-1.5 h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm font-medium"
          >
            <SlidersHorizontal className="w-4 h-4" /> Filters
          </button>
        </div>
      </div>

      {/* Main Split Layout */}
      <div className="flex gap-6 items-start">
        <aside className="hidden lg:block w-64 shrink-0 bg-white rounded-xl border border-slate-200 p-5 shadow-card sticky top-28">
          {filterPanel}
        </aside>

        {/* Mobile Filters Modal */}
        {mobileFiltersOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div className="fixed inset-0 bg-black/50" onClick={() => setMobileFiltersOpen(false)} />
            <div className="relative w-80 max-w-[85vw] bg-white h-full overflow-y-auto p-5 shadow-xl">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-slate-700"
              >
                <X className="w-4 h-4" /> Close Filters
              </button>
              {filterPanel}
            </div>
          </div>
        )}

        <div className="flex-1 min-w-0">
          {loading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-80 rounded-xl skeleton" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
              <p className="text-lg font-bold text-store-text">No matching products found</p>
              <p className="text-sm text-store-muted mt-1">
                Try adjusting your filters or searching with different keywords.
              </p>
              <button
                type="button"
                onClick={clearAll}
                className="mt-4 px-5 py-2.5 rounded-lg bg-store-primary text-white text-sm font-semibold hover:bg-indigo-700"
              >
                Clear All Filters
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {products.map((p) => (
                  <ProductCard key={p._id} product={p} />
                ))}
              </div>
              <Pagination
                page={pagination.page}
                totalPages={pagination.totalPages}
                onPageChange={(nextPage) => updateParam({ page: nextPage })}
              />
            </>
          )}

          {/* Recommended for You Section (directly supporting Sarah's Birthday Gift journey) */}
          {recommended.length > 0 && (
            <section className="mt-12 bg-indigo-50/70 rounded-2xl border border-indigo-100 p-5">
              <div className="flex items-center gap-2 mb-3">
                <Sparkles className="w-5 h-5 text-store-primary" />
                <h2 className="text-lg font-bold text-store-text">Recommended for You</h2>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
                {recommended.map((p) => (
                  <ProductCard key={p._id} product={p} />
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
