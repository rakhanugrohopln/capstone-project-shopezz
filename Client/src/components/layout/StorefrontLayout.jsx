import React, { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  Search,
  ShoppingCart,
  Heart,
  ArrowLeftRight,
  PackageCheck,
  ShieldCheck,
  Menu,
  X,
  Truck,
  Headphones,
  RotateCcw,
  Lock,
} from 'lucide-react';
import BrandLogo from '../common/BrandLogo.jsx';
import { useStore } from '../../context/StoreContext.jsx';

export default function StorefrontLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { cart, wishlistItems, compareProducts, categories, storeConfig } = useStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isDealsView = location.pathname === '/products' && location.search.includes('deals=true');

  const cartCount = cart?.summary?.itemCount || 0;
  const wishCount = wishlistItems?.length || 0;
  const compareCount = compareProducts?.length || 0;

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchTerm.trim();
    navigate(q ? `/products?q=${encodeURIComponent(q)}` : '/products');
    setMobileMenuOpen(false);
  };

  const navLinkCls = ({ isActive }) =>
    `text-xs lg:text-sm font-medium px-2.5 py-1.5 rounded-md whitespace-nowrap transition ${
      isActive ? 'bg-white/20 text-white' : 'text-indigo-100 hover:text-white hover:bg-white/10'
    }`;
  const customNavCls = (active) =>
    `text-xs lg:text-sm font-medium px-2.5 py-1.5 rounded-md whitespace-nowrap transition ${
      active ? 'bg-white/20 text-white' : 'text-indigo-100 hover:text-white hover:bg-white/10'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-store-bg text-store-text">
      {/* Main Brand Header */}
      <header className="sticky top-0 z-40 shadow-md no-print">
        <div className="bg-store-primary text-white">
          <div className="max-w-7xl mx-auto px-4 py-3 flex items-center gap-3 md:gap-6">
            <Link to="/" className="shrink-0" aria-label="ShopEZ Home">
              <BrandLogo variant="white" compact />
            </Link>

            <form onSubmit={handleSearch} className="hidden md:flex flex-1 max-w-2xl relative">
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search electronics, fashion accessories, bracelets, mobiles, brands..."
                aria-label="Search products"
                className="w-full h-10 pl-4 pr-11 rounded-lg bg-white text-store-text placeholder:text-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
              />
              <button
                type="submit"
                aria-label="Submit search"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-7 rounded-md flex items-center justify-center text-store-primary hover:bg-indigo-50"
              >
                <Search className="w-4 h-4" />
              </button>
            </form>

            <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
              <Link
                to="/wishlist"
                className="relative inline-flex items-center gap-1 px-2 py-1.5 rounded-lg hover:bg-white/10 text-sm"
                title="Wishlist"
                aria-label="Wishlist"
              >
                <Heart className="w-5 h-5" />
                {wishCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-amber-400 text-slate-900 text-[10px] font-bold flex items-center justify-center">
                    {wishCount}
                  </span>
                )}
              </Link>

              <Link
                to="/compare"
                className="relative inline-flex items-center gap-1 px-2 py-1.5 rounded-lg hover:bg-white/10 text-sm"
                title="Compare Products"
                aria-label="Compare Products"
              >
                <ArrowLeftRight className="w-5 h-5" />
                {compareCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-teal-400 text-slate-900 text-[10px] font-bold flex items-center justify-center">
                    {compareCount}
                  </span>
                )}
              </Link>

              <Link
                to="/cart"
                className="relative inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-sm font-semibold transition"
                aria-label="Shopping Cart"
              >
                <ShoppingCart className="w-5 h-5" />
                <span className="hidden sm:inline">Cart</span>
                <span
                  data-testid="cart-badge"
                  className="min-w-[20px] h-[20px] px-1 rounded-full bg-amber-400 text-slate-900 text-[11px] font-extrabold flex items-center justify-center"
                >
                  {cartCount}
                </span>
              </Link>

              <Link
                to="/admin/login"
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/30 text-xs font-semibold text-white hover:bg-white hover:text-store-primary transition whitespace-nowrap"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                Admin Login
              </Link>

              <button
                type="button"
                onClick={() => setMobileMenuOpen((v) => !v)}
                className="md:hidden p-1.5 rounded-lg hover:bg-white/10"
                aria-label="Toggle navigation menu"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {/* Mobile Search Bar */}
          <div className="md:hidden px-4 pb-3">
            <form onSubmit={handleSearch} className="relative">
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search products, categories, brands..."
                className="w-full h-9 pl-3 pr-10 rounded-lg bg-white text-store-text text-sm focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Search"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1 text-store-primary"
              >
                <Search className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>

        {/* Sub Navigation Bar */}
        <nav className="hidden md:block bg-indigo-700 border-t border-indigo-500/40" aria-label="Primary navigation">
          <div className="max-w-7xl mx-auto px-4 h-10 flex items-center gap-1 overflow-x-auto">
            <NavLink to="/" end className={navLinkCls}>Home</NavLink>
            <Link to="/products" className={customNavCls(location.pathname === '/products' && !isDealsView)}>All Products</Link>
            <NavLink to="/categories" className={navLinkCls}>Categories</NavLink>
            <Link to="/products?deals=true" className={customNavCls(isDealsView)}>Today&apos;s Deals</Link>
            <NavLink to="/wishlist" className={navLinkCls}>Wishlist</NavLink>
            <NavLink to="/compare" className={navLinkCls}>Compare</NavLink>
            <NavLink to="/my-orders" className={navLinkCls}>My Orders</NavLink>
            <NavLink to="/track-order" className={navLinkCls}>Track Order</NavLink>
            <div className="ml-auto hidden lg:flex items-center gap-1.5 text-[11px] text-indigo-100 whitespace-nowrap">
              <PackageCheck className="w-3.5 h-3.5 text-amber-300" />
              <span>Free standard delivery over Rp 500,000</span>
            </div>
          </div>
        </nav>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-indigo-800 text-white px-4 py-3 space-y-1 border-t border-indigo-600">
            {[
              ['/', 'Home'],
              ['/products', 'All Products'],
              ['/categories', 'Categories'],
              ['/products?deals=true', "Today's Deals"],
              ['/wishlist', `Wishlist (${wishCount})`],
              ['/compare', `Compare (${compareCount})`],
              ['/my-orders', 'My Orders'],
              ['/track-order', 'Track Order'],
              ['/cart', `Shopping Cart (${cartCount})`],
              ['/admin/login', 'Admin Login'],
            ].map(([to, label]) => (
              <Link
                key={to}
                to={to}
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2 rounded-lg text-sm font-medium hover:bg-white/10"
              >
                {label}
              </Link>
            ))}
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Shopping Benefits Strip */}
      <section className="bg-white border-t border-slate-200 mt-12 no-print">
        <div className="max-w-7xl mx-auto px-4 py-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { icon: Truck, title: 'Reliable Delivery', desc: 'Standard & Express options across Indonesia' },
            { icon: Lock, title: 'Safe Guest Checkout', desc: 'Shop immediately with protected session tracking' },
            { icon: RotateCcw, title: 'Easy Order Cancellations', desc: 'Cancel eligible orders anytime before shipment' },
            { icon: Headphones, title: 'Dedicated Support', desc: 'Real-time order updates and verified reviews' },
          ].map((item) => (
            <div key={item.title} className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-lg bg-indigo-50 text-store-primary flex items-center justify-center shrink-0">
                <item.icon className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-store-text">{item.title}</h3>
                <p className="text-xs text-store-muted mt-0.5">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-300 no-print">
        <div className="max-w-7xl mx-auto px-4 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-1">
            <BrandLogo variant="dark" />
            <p className="mt-3 text-xs font-semibold text-white">
              ShopEZ: One-Stop Shop for Online Purchases
            </p>
            <p className="mt-2 text-xs text-slate-400 leading-relaxed">
              Your trusted online destination for electronics, fashion accessories, footwear, sports equipment, home essentials, and curated gifts.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white mb-3">Shop Categories</h4>
            <ul className="space-y-1.5 text-xs">
              {categories.slice(0, 6).map((cat) => (
                <li key={cat._id}>
                  <Link to={`/products?category=${cat.slug}`} className="hover:text-white transition">
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white mb-3">Customer Care</h4>
            <ul className="space-y-1.5 text-xs">
              <li><Link to="/my-orders" className="hover:text-white">My Orders</Link></li>
              <li><Link to="/track-order" className="hover:text-white">Track Order</Link></li>
              <li><Link to="/wishlist" className="hover:text-white">Wishlist</Link></li>
              <li><Link to="/compare" className="hover:text-white">Compare Products</Link></li>
              <li><Link to="/cart" className="hover:text-white">Shopping Cart</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white mb-3">Store Information</h4>
            <p className="text-xs text-slate-400">{storeConfig?.storeAddress || 'Jl. Jenderal Sudirman No. 45, Jakarta, Indonesia'}</p>
            <p className="text-xs text-slate-400 mt-1.5">Email: {storeConfig?.storeEmail || 'support@shopez.local'}</p>
            <p className="text-xs text-slate-400 mt-1">Phone: {storeConfig?.storePhone || '+62 21 5550 1234'}</p>
            <p className="text-[11px] text-amber-300/90 mt-3 leading-relaxed">
              Note: Online bank transfer and digital wallet options are simulated payment methods. No real financial charges are made.
            </p>
          </div>
        </div>

        <div className="border-t border-slate-800">
          <div className="max-w-7xl mx-auto px-4 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
            <span>&copy; {new Date().getFullYear()} ShopEZ: One-Stop Shop for Online Purchases. All rights reserved.</span>
            <span>Currency: Indonesian Rupiah (IDR) &bull; Timezone: Asia/Jakarta</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
