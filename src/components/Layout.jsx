'use client';

import { useState, useEffect, useRef } from 'react';
import { Link, NavLink, useNavigate } from '@/lib/nextRouterCompat';
import {
  Search,
  Sun,
  Moon,
  Menu,
  X,
  User,
  LayoutDashboard,
  ShieldCheck,
  LogOut,
  BookOpen,
  Heart,
  ShoppingCart,
  ChevronDown,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { useStore } from '../context/StoreContext.jsx';
import { apiRequest } from '../lib/api.js';
import { formatInr } from '../lib/format.js';

const PRIMARY_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/journals', label: 'Journals' },
  { to: '/categories', label: 'Categories' },
  { to: '/books', label: 'Books' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
];

const MORE_LINKS = [
  { to: '/authors', label: 'Authors' },
  { to: '/publish', label: 'Publish Your Book' },
  { to: '/blog', label: 'Blog' },
  { to: '/events', label: 'Events' },
  { to: '/faq', label: 'FAQ' },
];

const NAV_LINKS = [...PRIMARY_LINKS, ...MORE_LINKS];

export function BrandLogo({ compact = false }) {
  return (
    <Link to="/" className="flex items-center gap-2.5 group shrink-0">
      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gold text-navy font-devanagari text-xl font-bold shadow-sm transition group-hover:scale-105">
        अ
      </span>
      <span className="leading-tight">
        <span className="block font-serif text-base sm:text-lg font-bold tracking-wide text-white">
          MAA AKSHARA
        </span>
        {!compact && (
          <span className="block text-[9.5px] font-medium tracking-[0.22em] text-gold">
            PUBLICATIONS
          </span>
        )}
      </span>
    </Link>
  );
}

export function Layout({ children }) {
  const { user, isAdmin, logout } = useAuth();
  const { dark, toggleTheme } = useTheme();
  const { cartCount, wishlistCount } = useStore();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [showSug, setShowSug] = useState(false);
  const searchRef = useRef(null);
  const menuRef = useRef(null);
  const moreRef = useRef(null);

  useEffect(() => {
    const onClick = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) setShowSug(false);
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
      if (moreRef.current && !moreRef.current.contains(e.target)) setMoreOpen(false);
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await apiRequest(`/journals?q=${encodeURIComponent(q)}`);
        setSuggestions((res.journals || []).slice(0, 5));
        setShowSug(true);
      } catch {
        setSuggestions([]);
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [query]);

  const onSearchSubmit = (e) => {
    e.preventDefault();
    setShowSug(false);
    navigate(`/journals${query.trim() ? `?q=${encodeURIComponent(query.trim())}` : ''}`);
  };

  const handleLogout = async () => {
    setMenuOpen(false);
    await logout();
    navigate('/');
  };

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 bg-navy-deep text-white shadow-md">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 sm:px-6 lg:gap-6">
          <BrandLogo />

          {/* Desktop Search */}
          <form onSubmit={onSearchSubmit} ref={searchRef} className="relative hidden flex-1 max-w-xl md:block">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onFocus={() => suggestions.length > 0 && setShowSug(true)}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search journals by title, ISSN, topic, or volume..."
              className="w-full rounded-full bg-white py-2 pl-10 pr-4 text-sm text-navy placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-gold"
            />
            {showSug && suggestions.length > 0 && (
              <div className="absolute left-0 right-0 top-12 z-50 overflow-hidden rounded-xl border border-slate-200 bg-white text-navy shadow-2xl dark:border-[#24325a] dark:bg-[#121d38] dark:text-slate-100">
                {suggestions.map((j) => (
                  <Link
                    key={j.id}
                    to={`/journals/${j.slug}`}
                    onClick={() => setShowSug(false)}
                    className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-2.5 text-sm hover:bg-paper dark:border-[#24325a] dark:hover:bg-[#1b294d]"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{j.title}</p>
                      <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                        {j.volume} {j.issue} • {j.publication_year}
                        {j.issn ? ` • ISSN ${j.issn}` : ''}
                      </p>
                    </div>
                    <span className="shrink-0 font-semibold text-royal dark:text-gold">
                      {formatInr(j.price_inr)}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </form>

          <div className="ml-auto flex items-center gap-2">
            <Link
              to="/wishlist"
              title="Wishlist"
              className="relative flex h-9 w-9 items-center justify-center rounded-full border border-white/20 text-slate-200 transition hover:border-gold hover:text-gold"
              aria-label="Wishlist"
            >
              <Heart className="h-4 w-4" />
              {wishlistCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-gold px-1 text-[9px] font-bold text-navy">
                  {wishlistCount}
                </span>
              )}
            </Link>

            <Link
              to="/cart"
              title="Cart"
              className="relative flex h-9 w-9 items-center justify-center rounded-full border border-white/20 text-slate-200 transition hover:border-gold hover:text-gold"
              aria-label="Shopping cart"
            >
              <ShoppingCart className="h-4 w-4" />
              {cartCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-gold px-1 text-[9px] font-bold text-navy">
                  {cartCount}
                </span>
              )}
            </Link>

            <button
              onClick={toggleTheme}
              title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 text-slate-200 transition hover:border-gold hover:text-gold"
              aria-label="Toggle color theme"
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {user ? (
              <div className="relative" ref={menuRef}>
                <button
                  onClick={() => setMenuOpen((o) => !o)}
                  className="flex items-center gap-2 rounded-full border border-gold/50 bg-white/5 px-3 py-1.5 text-sm font-medium text-white transition hover:bg-white/10"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gold text-xs font-bold text-navy">
                    {user.full_name?.charAt(0)?.toUpperCase() || 'U'}
                  </span>
                  <span className="hidden sm:inline max-w-[120px] truncate">
                    {user.full_name}
                  </span>
                </button>
                {menuOpen && (
                  <div className="absolute right-0 top-12 z-50 w-56 overflow-hidden rounded-xl border border-slate-200 bg-white py-1.5 text-sm text-navy shadow-2xl dark:border-[#24325a] dark:bg-[#121d38] dark:text-slate-100">
                    <div className="border-b border-slate-100 px-4 py-2 dark:border-[#24325a]">
                      <p className="truncate font-semibold">{user.full_name}</p>
                      <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                        {user.email}
                      </p>
                      <span className="mt-1 inline-block rounded-full bg-gold/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-gold-dark dark:text-gold">
                        {user.role}
                      </span>
                    </div>
                    <Link
                      to="/dashboard"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 hover:bg-paper dark:hover:bg-[#1b294d]"
                    >
                      <LayoutDashboard className="h-4 w-4 text-gold" />
                      My Dashboard
                    </Link>
                    {isAdmin && (
                      <Link
                        to="/admin"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 hover:bg-paper dark:hover:bg-[#1b294d]"
                      >
                        <ShieldCheck className="h-4 w-4 text-emerald-600" />
                        Admin Panel
                      </Link>
                    )}
                    <button
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2.5 px-4 py-2 text-left text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/30"
                    >
                      <LogOut className="h-4 w-4" />
                      Sign out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="hidden sm:flex items-center gap-2">
                <Link
                  to="/login"
                  className="rounded-full border border-white/25 px-4 py-1.5 text-sm font-medium text-white transition hover:border-gold hover:text-gold"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="rounded-full bg-gold px-4 py-1.5 text-sm font-semibold text-navy transition hover:bg-gold-light"
                >
                  Register
                </Link>
              </div>
            )}

            <button
              onClick={() => setMobileOpen((o) => !o)}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 text-white md:hidden"
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Navigation Bar */}
        <nav className="border-t border-white/10 bg-navy">
          <div className="mx-auto hidden max-w-7xl items-center justify-between px-4 sm:px-6 md:flex">
            <div className="flex items-center gap-1">
              {PRIMARY_LINKS.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={link.to === '/'}
                  className={({ isActive }) =>
                    `px-3.5 py-2.5 text-sm font-medium whitespace-nowrap transition ${
                      isActive
                        ? 'border-b-2 border-gold text-gold'
                        : 'border-b-2 border-transparent text-slate-200 hover:text-gold'
                    }`
                  }
                >
                  {link.label}
                </NavLink>
              ))}

              <div className="relative" ref={moreRef}>
                <button
                  type="button"
                  onClick={() => setMoreOpen((o) => !o)}
                  className="inline-flex items-center gap-1 border-b-2 border-transparent px-3.5 py-2.5 text-sm font-medium text-slate-200 transition hover:text-gold"
                >
                  More
                  <ChevronDown className={`h-3.5 w-3.5 transition ${moreOpen ? 'rotate-180' : ''}`} />
                </button>
                {moreOpen && (
                  <div className="absolute left-0 top-full z-50 w-48 overflow-hidden rounded-b-xl border border-t-0 border-slate-200 bg-white py-1 text-sm text-navy shadow-xl dark:border-[#24325a] dark:bg-[#121d38] dark:text-slate-100">
                    {MORE_LINKS.map((ml) => (
                      <Link
                        key={ml.to}
                        to={ml.to}
                        onClick={() => setMoreOpen(false)}
                        className="block px-4 py-2 hover:bg-paper hover:text-royal dark:hover:bg-[#1b294d] dark:hover:text-gold"
                      >
                        {ml.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-300">
              {user && (
                <Link to="/dashboard" className="hover:text-gold flex items-center gap-1.5">
                  <BookOpen className="h-3.5 w-3.5 text-gold" />
                  My Library
                </Link>
              )}
              {isAdmin && (
                <Link to="/admin" className="hover:text-gold flex items-center gap-1.5 font-semibold text-gold">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Admin Panel
                </Link>
              )}
            </div>
          </div>

          {/* Mobile Drawer */}
          {mobileOpen && (
            <div className="space-y-2 border-t border-white/10 px-4 py-3 md:hidden">
              <form onSubmit={onSearchSubmit} className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search journals..."
                  className="w-full rounded-lg bg-white py-2 pl-9 pr-3 text-sm text-navy"
                />
              </form>
              <div className="flex flex-col divide-y divide-white/10">
                {NAV_LINKS.map((link) => (
                  <Link
                    key={link.to}
                    to={link.to}
                    onClick={() => setMobileOpen(false)}
                    className="py-2.5 text-sm text-slate-200 hover:text-gold"
                  >
                    {link.label}
                  </Link>
                ))}
                {user ? (
                  <>
                    <Link
                      to="/dashboard"
                      onClick={() => setMobileOpen(false)}
                      className="py-2.5 text-sm text-gold"
                    >
                      My Dashboard
                    </Link>
                    {isAdmin && (
                      <Link
                        to="/admin"
                        onClick={() => setMobileOpen(false)}
                        className="py-2.5 text-sm font-semibold text-emerald-400"
                      >
                        Admin Panel
                      </Link>
                    )}
                    <button
                      onClick={() => {
                        setMobileOpen(false);
                        handleLogout();
                      }}
                      className="py-2.5 text-left text-sm text-rose-400"
                    >
                      Sign out
                    </button>
                  </>
                ) : (
                  <div className="flex gap-2 pt-3">
                    <Link
                      to="/login"
                      onClick={() => setMobileOpen(false)}
                      className="flex-1 rounded-lg border border-white/30 py-2 text-center text-sm"
                    >
                      Login
                    </Link>
                    <Link
                      to="/register"
                      onClick={() => setMobileOpen(false)}
                      className="flex-1 rounded-lg bg-gold py-2 text-center text-sm font-semibold text-navy"
                    >
                      Register
                    </Link>
                  </div>
                )}
              </div>
            </div>
          )}
        </nav>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="bg-navy-deep text-slate-300">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-14 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          <div className="space-y-3">
            <BrandLogo />
            <p className="text-sm leading-relaxed text-slate-400">
              We bring author and reader together. Peer-reviewed research journals, academic
              monographs, and educational resources from Maa Akshara Group of Publications.
            </p>
            <p className="font-devanagari text-sm text-gold">माँ अक्षरा प्रकाशन</p>
          </div>
          <div>
            <h3 className="font-serif text-base font-semibold text-white mb-3">Shop &amp; Explore</h3>
            <ul className="space-y-2 text-sm text-slate-400">
              <li><Link to="/journals" className="hover:text-gold">Journal Library</Link></li>
              <li><Link to="/books" className="hover:text-gold">All Books</Link></li>
              <li><Link to="/best-sellers" className="hover:text-gold">Best Sellers</Link></li>
              <li><Link to="/new-arrivals" className="hover:text-gold">New Arrivals</Link></li>
              <li><Link to="/orders" className="hover:text-gold">Track an Order</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="font-serif text-base font-semibold text-white mb-3">Publish &amp; Community</h3>
            <ul className="space-y-2 text-sm text-slate-400">
              <li><Link to="/publish" className="hover:text-gold">Publish Your Book</Link></li>
              <li><Link to="/publish/manuscript" className="hover:text-gold">Submit Manuscript</Link></li>
              <li><Link to="/publish/bulk-order" className="hover:text-gold">Bulk Orders</Link></li>
              <li><Link to="/blog" className="hover:text-gold">Blog</Link></li>
              <li><Link to="/events" className="hover:text-gold">Events</Link></li>
              <li><Link to="/faq" className="hover:text-gold">FAQ</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="font-serif text-base font-semibold text-white mb-3">Policies</h3>
            <ul className="space-y-2 text-sm text-slate-400">
              <li><Link to="/policy/privacy" className="hover:text-gold">Privacy Policy</Link></li>
              <li><Link to="/policy/terms" className="hover:text-gold">Terms &amp; Conditions</Link></li>
              <li><Link to="/policy/shipping" className="hover:text-gold">Shipping Policy</Link></li>
              <li><Link to="/policy/refund" className="hover:text-gold">Refund &amp; Cancellation</Link></li>
              <li><Link to="/policy/copyright" className="hover:text-gold">Copyright &amp; View-Only Notice</Link></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/10 py-5">
          <p className="text-center text-xs text-slate-400">
            © {new Date().getFullYear()} Maa Akshara Group of Publications. All rights reserved. Protected digital editions are licensed for view-only access.
          </p>
        </div>
      </footer>
    </div>
  );
}
