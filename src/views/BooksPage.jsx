'use client';

import { useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from '@/lib/nextRouterCompat';
import { Search, Heart, ShoppingCart, ArrowLeft, BookOpen, Check } from 'lucide-react';
import { SAMPLE_BOOKS, BOOK_CATEGORIES } from '../data/catalog.js';
import { useStore } from '../context/StoreContext.jsx';
import { useToast } from '../components/Toast.jsx';
import { formatInr, discountPercent } from '../lib/format.js';

export function BookCover({ book, className = '' }) {
  return (
    <div
      style={{ backgroundColor: book.color }}
      className={`relative flex aspect-[2/3] flex-col justify-between overflow-hidden rounded-r-xl rounded-l-sm border-l-[6px] border-black/30 p-4 text-white shadow-md ${className}`}
    >
      <span className="text-[9px] font-semibold uppercase tracking-[0.18em] text-gold-light">
        Maa Akshara
      </span>
      <span className="font-serif text-base font-bold leading-snug">{book.title}</span>
      <span className="text-[10px] tracking-wider opacity-85">{book.author}</span>
    </div>
  );
}

export function BookCard({ book }) {
  const { addToCart, isInWishlist, toggleWishlist } = useStore();
  const { notify } = useToast();
  const wished = isInWishlist(book.id);
  const off = discountPercent(book.price, book.mrp);
  const tagLabel =
    book.badge === 'featured'
      ? 'Featured'
      : book.badge === 'best-seller'
      ? 'Best seller'
      : 'New';

  return (
    <div className="card-editorial group flex flex-col p-3.5 hover:-translate-y-1 hover:shadow-editorial">
      <Link to={`/books/${book.id}`} className="relative block">
        <BookCover book={book} className="transition duration-300 group-hover:scale-[1.02]" />
        <span className="absolute left-2.5 top-2.5 rounded-full bg-gold px-2.5 py-0.5 text-[10px] font-bold text-navy shadow">
          {tagLabel}
        </span>
      </Link>

      <div className="mt-3 flex flex-1 flex-col">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-royal dark:text-gold">
          {book.categoryName}
        </span>
        <Link to={`/books/${book.id}`}>
          <h3 className="mt-0.5 font-serif text-base font-bold text-navy group-hover:text-royal dark:text-white dark:group-hover:text-gold">
            {book.title}
          </h3>
        </Link>
        <Link
          to={`/authors/${book.authorId}`}
          className="text-xs text-slate-500 hover:text-royal dark:text-slate-400"
        >
          {book.author}
        </Link>

        <div className="mt-2 flex items-baseline gap-1.5">
          <span className="text-base font-bold text-navy dark:text-white">
            {formatInr(book.price)}
          </span>
          <span className="text-xs text-slate-400 line-through">{formatInr(book.mrp)}</span>
          <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
            {off}% off
          </span>
        </div>

        <div className="mt-auto pt-3 flex gap-2">
          <button
            onClick={() => {
              addToCart(book.id);
              notify(`Added "${book.title}" to cart.`, 'success');
            }}
            className="btn-gold flex-1 py-1.5 text-xs"
          >
            <ShoppingCart className="h-3.5 w-3.5" />
            Add
          </button>
          <button
            onClick={() => {
              toggleWishlist(book.id);
              notify(wished ? 'Removed from wishlist.' : 'Saved to wishlist.', 'info');
            }}
            aria-label="Toggle wishlist"
            className={`rounded-lg border px-2.5 py-1.5 transition ${
              wished
                ? 'border-rose-400 bg-rose-50 text-rose-600 dark:bg-rose-950/30 dark:text-rose-400'
                : 'border-slate-200 text-slate-500 hover:border-gold hover:text-navy dark:border-[#24325a] dark:text-slate-300'
            }`}
          >
            <Heart className={`h-3.5 w-3.5 ${wished ? 'fill-current' : ''}`} />
          </button>
        </div>
      </div>
    </div>
  );
}

export function BooksPage({ presetFilter = '', heading = 'All Books', subtitle = 'Explore academic books, references, and teaching resources from Maa Akshara Publications.' }) {
  const { category: catParam } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const q = searchParams.get('q') || '';
  const activeCat = catParam || searchParams.get('category') || '';
  const [queryInput, setQueryInput] = useState(q);

  const books = useMemo(() => {
    let list = [...SAMPLE_BOOKS];
    if (presetFilter) list = list.filter((b) => b.badge === presetFilter);
    if (activeCat) list = list.filter((b) => b.category === activeCat);
    if (q.trim()) {
      const needle = q.trim().toLowerCase();
      list = list.filter((b) =>
        `${b.title} ${b.author} ${b.categoryName} ${b.isbn}`.toLowerCase().includes(needle)
      );
    }
    return list;
  }, [presetFilter, activeCat, q]);

  const catInfo = BOOK_CATEGORIES.find((c) => c.slug === activeCat);

  const setCat = (slug) => {
    const next = new URLSearchParams(searchParams);
    if (slug) next.set('category', slug);
    else next.delete('category');
    setSearchParams(next);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="mb-6 rounded-2xl bg-navy px-6 py-10 text-white sm:px-10">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
          Online Bookstore
        </p>
        <h1 className="mt-2 font-serif text-3xl font-bold sm:text-4xl">
          {catInfo ? catInfo.name : heading}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-300">
          {catInfo ? catInfo.description : subtitle}
        </p>
      </div>

      <p className="mb-6 rounded-xl border-l-4 border-gold bg-white px-4 py-3 text-xs text-slate-600 shadow-sm dark:bg-[#121d38] dark:text-slate-300">
        Sample catalog note: Book titles, authors, ISBNs, and prices shown below are clearly
        labelled samples migrated from the original static HTML website. Published research journals
        live inside the live Supabase-backed <Link to="/journals" className="font-semibold text-royal underline dark:text-gold">Journal Library</Link>.
      </p>

      <div className="card-editorial mb-6 p-4 space-y-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const next = new URLSearchParams(searchParams);
            if (queryInput.trim()) next.set('q', queryInput.trim());
            else next.delete('q');
            setSearchParams(next);
          }}
          className="relative"
        >
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={queryInput}
            onChange={(e) => setQueryInput(e.target.value)}
            placeholder="Search books by title, author, ISBN, or category..."
            className="input-field pl-10"
          />
        </form>

        <div className="flex flex-wrap gap-2">
          <Link
            to="/books"
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              !presetFilter && !activeCat
                ? 'bg-navy text-gold dark:bg-gold dark:text-navy'
                : 'border border-slate-200 bg-paper text-slate-600 hover:border-gold dark:border-[#24325a] dark:bg-[#0d162c] dark:text-slate-300'
            }`}
          >
            All Books
          </Link>
          <Link
            to="/featured"
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              presetFilter === 'featured'
                ? 'bg-navy text-gold dark:bg-gold dark:text-navy'
                : 'border border-slate-200 bg-paper text-slate-600 hover:border-gold dark:border-[#24325a] dark:bg-[#0d162c] dark:text-slate-300'
            }`}
          >
            Featured
          </Link>
          <Link
            to="/best-sellers"
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              presetFilter === 'best-seller'
                ? 'bg-navy text-gold dark:bg-gold dark:text-navy'
                : 'border border-slate-200 bg-paper text-slate-600 hover:border-gold dark:border-[#24325a] dark:bg-[#0d162c] dark:text-slate-300'
            }`}
          >
            Best Sellers
          </Link>
          <Link
            to="/new-arrivals"
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              presetFilter === 'new-arrival'
                ? 'bg-navy text-gold dark:bg-gold dark:text-navy'
                : 'border border-slate-200 bg-paper text-slate-600 hover:border-gold dark:border-[#24325a] dark:bg-[#0d162c] dark:text-slate-300'
            }`}
          >
            New Arrivals
          </Link>
          {!catParam &&
            BOOK_CATEGORIES.map((c) => (
              <button
                key={c.slug}
                onClick={() => setCat(c.slug === activeCat ? '' : c.slug)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  activeCat === c.slug
                    ? 'bg-royal text-white'
                    : 'border border-slate-200 bg-white text-slate-600 hover:border-gold dark:border-[#24325a] dark:bg-[#121d38] dark:text-slate-300'
                }`}
              >
                {c.name}
              </button>
            ))}
        </div>
      </div>

      {books.length === 0 ? (
        <div className="card-editorial py-16 text-center">
          <BookOpen className="mx-auto h-10 w-10 text-slate-400 mb-2" />
          <p className="text-sm text-slate-500">No sample books matched your filter.</p>
          <Link to="/books" className="btn-gold mt-4">View All Books</Link>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {books.map((book) => (
            <BookCard key={book.id} book={book} />
          ))}
        </div>
      )}
    </div>
  );
}

export function BookDetailPage() {
  const { id } = useParams();
  const book = SAMPLE_BOOKS.find((b) => String(b.id) === String(id) || b.slug === id);
  const { addToCart, isInWishlist, toggleWishlist } = useStore();
  const { notify } = useToast();
  const [added, setAdded] = useState(false);

  if (!book) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="font-serif text-2xl font-bold text-navy dark:text-white">Book not found</h1>
        <Link to="/books" className="btn-gold mt-5">Back to Books</Link>
      </div>
    );
  }

  const wished = isInWishlist(book.id);
  const off = discountPercent(book.price, book.mrp);
  const related = SAMPLE_BOOKS.filter((b) => b.id !== book.id && b.category === book.category).slice(0, 4);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <Link to="/books" className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-royal hover:text-gold dark:text-gold">
        <ArrowLeft className="h-4 w-4" />
        Back to Books
      </Link>

      <div className="card-editorial p-6 sm:p-8 grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-4 flex justify-center">
          <div className="w-full max-w-[270px]">
            <BookCover book={book} className="p-6 shadow-editorial" />
          </div>
        </div>
        <div className="lg:col-span-8 space-y-4">
          <span className="inline-block rounded-full bg-gold/20 px-3 py-1 text-xs font-semibold text-gold-dark dark:text-gold">
            {book.categoryName} • Sample Listing
          </span>
          <h1 className="font-serif text-3xl font-bold text-navy dark:text-white sm:text-4xl">
            {book.title}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            By{' '}
            <Link to={`/authors/${book.authorId}`} className="font-semibold text-royal hover:underline dark:text-gold">
              {book.author}
            </Link>
          </p>

          <div className="flex items-baseline gap-3 pt-1">
            <span className="font-serif text-3xl font-bold text-navy dark:text-white">
              {formatInr(book.price)}
            </span>
            <span className="text-sm text-slate-400 line-through">{formatInr(book.mrp)}</span>
            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
              Save {off}%
            </span>
          </div>

          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {book.description}
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-2">
            <div className="rounded-xl border border-slate-200 bg-paper p-3 dark:border-[#24325a] dark:bg-[#0d162c]">
              <span className="block text-slate-400 uppercase text-[10px]">ISBN</span>
              <span className="font-semibold text-navy dark:text-white">{book.isbn}</span>
            </div>
            <div className="rounded-xl border border-slate-200 bg-paper p-3 dark:border-[#24325a] dark:bg-[#0d162c]">
              <span className="block text-slate-400 uppercase text-[10px]">Pages</span>
              <span className="font-semibold text-navy dark:text-white">{book.pages}</span>
            </div>
            <div className="rounded-xl border border-slate-200 bg-paper p-3 dark:border-[#24325a] dark:bg-[#0d162c]">
              <span className="block text-slate-400 uppercase text-[10px]">Language</span>
              <span className="font-semibold text-navy dark:text-white">{book.language}</span>
            </div>
            <div className="rounded-xl border border-slate-200 bg-paper p-3 dark:border-[#24325a] dark:bg-[#0d162c]">
              <span className="block text-slate-400 uppercase text-[10px]">Binding</span>
              <span className="font-semibold text-navy dark:text-white">{book.binding}</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-4">
            <button
              onClick={() => {
                addToCart(book.id);
                setAdded(true);
                notify(`Added "${book.title}" to cart.`, 'success');
                setTimeout(() => setAdded(false), 1800);
              }}
              className="btn-gold px-6 py-3"
            >
              {added ? <Check className="h-4 w-4" /> : <ShoppingCart className="h-4 w-4" />}
              {added ? 'Added to Cart' : 'Add to Cart'}
            </button>
            <button
              onClick={() => {
                toggleWishlist(book.id);
                notify(wished ? 'Removed from wishlist.' : 'Saved to wishlist.', 'info');
              }}
              className="btn-outline px-5 py-3"
            >
              <Heart className={`h-4 w-4 ${wished ? 'fill-rose-500 text-rose-500' : ''}`} />
              {wished ? 'Saved in Wishlist' : 'Save to Wishlist'}
            </button>
            <Link to="/publish/bulk-order" className="btn-navy px-5 py-3">
              Request Bulk Order
            </Link>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-12">
          <h2 className="font-serif text-2xl font-bold text-navy dark:text-white">Related Titles</h2>
          <div className="gold-rule mb-6" />
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((b) => (
              <BookCard key={b.id} book={b} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
