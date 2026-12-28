'use client';

import { useState } from 'react';
import { Link } from '@/lib/nextRouterCompat';
import { ShoppingCart, Heart, Trash2, Plus, Minus, ArrowRight, PackageCheck } from 'lucide-react';
import { useStore } from '../context/StoreContext.jsx';
import { useToast } from '../components/Toast.jsx';
import { apiRequest } from '../lib/api.js';
import { formatInr } from '../lib/format.js';
import { BookCover } from './BooksPage.jsx';

export function CartPage() {
  const { cartItems, cartTotal, cartSavings, updateCartQty, removeFromCart, clearCart } = useStore();
  const { notify } = useToast();
  const [form, setForm] = useState({ name: '', email: '', phone: '' });
  const [submitting, setSubmitting] = useState(false);

  const handleEnquiryOrder = async (e) => {
    e.preventDefault();
    if (cartItems.length === 0) return;
    setSubmitting(true);
    try {
      const summary = cartItems
        .map((i) => `${i.book.title} x ${i.qty} (${formatInr(i.book.price * i.qty)})`)
        .join('\n');
      await apiRequest('/contact', {
        method: 'POST',
        body: {
          name: form.name,
          email: form.email,
          subject: `Book Order Enquiry (${cartItems.length} item${cartItems.length > 1 ? 's' : ''})`,
          message: `Phone: ${form.phone}\n\nRequested Books:\n${summary}\n\nEstimated Total: ${formatInr(cartTotal)}`,
        },
      });
      clearCart();
      setForm({ name: '', email: '', phone: '' });
      notify('Order enquiry sent to Maa Akshara team!', 'success');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="mb-8 rounded-2xl bg-navy px-6 py-10 text-white sm:px-10">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">Shopping Bag</p>
        <h1 className="mt-2 font-serif text-3xl font-bold sm:text-4xl">Your Cart</h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-300">
          Review your selected sample books and submit an order enquiry. Digital journals unlock
          instantly via Razorpay directly from the Journal Library.
        </p>
      </div>

      {cartItems.length === 0 ? (
        <div className="card-editorial py-16 text-center px-6">
          <ShoppingCart className="mx-auto h-12 w-12 text-slate-400 mb-3" />
          <h2 className="font-serif text-xl font-bold text-navy dark:text-white">Your cart is empty</h2>
          <p className="mt-1 text-sm text-slate-500">Explore our books catalog or peer-reviewed journals.</p>
          <div className="mt-5 flex justify-center gap-3">
            <Link to="/books" className="btn-gold">Browse Books</Link>
            <Link to="/journals" className="btn-outline">Journal Library</Link>
          </div>
        </div>
      ) : (
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8 space-y-4">
            {cartItems.map(({ book, qty }) => (
              <div key={book.id} className="card-editorial flex items-center gap-4 p-4">
                <Link to={`/books/${book.id}`} className="w-16 shrink-0">
                  <BookCover book={book} className="p-2 text-[9px]" />
                </Link>
                <div className="min-w-0 flex-1">
                  <Link to={`/books/${book.id}`} className="font-serif text-lg font-bold text-navy hover:text-royal dark:text-white">
                    {book.title}
                  </Link>
                  <p className="text-xs text-slate-500">{book.author}</p>
                  <p className="mt-1 font-bold text-navy dark:text-gold">{formatInr(book.price)}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => updateCartQty(book.id, qty - 1)}
                    className="rounded-lg border p-1.5 hover:border-gold"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-6 text-center text-sm font-semibold">{qty}</span>
                  <button
                    onClick={() => updateCartQty(book.id, qty + 1)}
                    className="rounded-lg border p-1.5 hover:border-gold"
                    aria-label="Increase quantity"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
                <button
                  onClick={() => removeFromCart(book.id)}
                  className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg dark:hover:bg-rose-950/30"
                  aria-label="Remove item"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="lg:col-span-4">
            <form onSubmit={handleEnquiryOrder} className="card-editorial p-6 space-y-4">
              <h2 className="font-serif text-xl font-bold text-navy dark:text-white">
                Order Summary
              </h2>
              <div className="space-y-2 border-y border-slate-100 py-3 text-sm dark:border-[#24325a]">
                <div className="flex justify-between">
                  <span className="text-slate-500">Savings</span>
                  <span className="text-emerald-600 font-semibold">-{formatInr(cartSavings)}</span>
                </div>
                <div className="flex justify-between text-lg font-bold text-navy dark:text-white">
                  <span>Total</span>
                  <span>{formatInr(cartTotal)}</span>
                </div>
              </div>
              <input
                required
                placeholder="Your full name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="input-field"
              />
              <input
                type="email"
                required
                placeholder="Email address"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="input-field"
              />
              <input
                required
                placeholder="Phone number"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="input-field"
              />
              <button type="submit" disabled={submitting} className="btn-gold w-full py-3">
                {submitting ? 'Submitting...' : 'Submit Order Enquiry'}
                <ArrowRight className="h-4 w-4" />
              </button>
              <p className="text-[11px] text-center text-slate-400">
                Print book checkout enquiry is saved to Supabase &amp; reviewed in the Admin Panel.
              </p>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export function WishlistPage() {
  const { wishlistBooks, addToCart, removeFromWishlist } = useStore();
  const { notify } = useToast();

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="mb-8 rounded-2xl bg-navy px-6 py-10 text-white sm:px-10">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">Saved Titles</p>
        <h1 className="mt-2 font-serif text-3xl font-bold sm:text-4xl">Your Wishlist</h1>
      </div>

      {wishlistBooks.length === 0 ? (
        <div className="card-editorial py-16 text-center px-6">
          <Heart className="mx-auto h-12 w-12 text-slate-400 mb-3" />
          <h2 className="font-serif text-xl font-bold text-navy dark:text-white">
            Nothing saved yet
          </h2>
          <p className="mt-1 text-sm text-slate-500">Tap the heart icon on any book to save it here.</p>
          <Link to="/books" className="btn-gold mt-5">Browse Books</Link>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {wishlistBooks.map((book) => (
            <div key={book.id} className="card-editorial p-4 flex flex-col">
              <Link to={`/books/${book.id}`}>
                <BookCover book={book} />
              </Link>
              <h3 className="mt-3 font-serif text-lg font-bold text-navy dark:text-white">
                {book.title}
              </h3>
              <p className="text-xs text-slate-500">{book.author}</p>
              <p className="mt-1 font-bold text-navy dark:text-gold">{formatInr(book.price)}</p>
              <div className="mt-auto pt-3 flex gap-2">
                <button
                  onClick={() => {
                    addToCart(book.id);
                    notify(`Moved "${book.title}" to cart.`, 'success');
                  }}
                  className="btn-gold flex-1 py-1.5 text-xs"
                >
                  Add to Cart
                </button>
                <button
                  onClick={() => removeFromWishlist(book.id)}
                  className="rounded-lg border px-2.5 py-1.5 text-rose-500 hover:border-rose-400"
                  aria-label="Remove from wishlist"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function OrdersPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <div className="card-editorial p-8 text-center space-y-4">
        <PackageCheck className="mx-auto h-12 w-12 text-gold" />
        <h1 className="font-serif text-3xl font-bold text-navy dark:text-white">
          Orders &amp; Payment History
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Your verified journal purchases, active subscriptions, and Razorpay receipts are
          available inside your Reader Dashboard. Printed book order tracking will appear here once
          online print checkout is enabled.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link to="/dashboard?tab=payments" className="btn-gold">
            View Payment History
          </Link>
          <Link to="/dashboard" className="btn-outline">
            Open My Library
          </Link>
        </div>
      </div>
    </div>
  );
}
