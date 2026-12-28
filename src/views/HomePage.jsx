'use client';

import { useEffect, useState } from 'react';
import { Link } from '@/lib/nextRouterCompat';
import {
  ArrowRight,
  BookOpen,
  ShieldCheck,
  Eye,
  CreditCard,
  Lock,
  Sparkles,
  CheckCircle2,
  FileText,
  Layers,
} from 'lucide-react';
import { apiRequest } from '../lib/api.js';
import { JournalCard } from '../components/JournalCard.jsx';
import { useToast } from '../components/Toast.jsx';
import { formatInr } from '../lib/format.js';
import { SAMPLE_BOOKS, BLOG_POSTS } from '../data/catalog.js';
import { BookCard } from './BooksPage.jsx';

export function HomePage() {
  const [journals, setJournals] = useState([]);
  const [categories, setCategories] = useState([]);
  const [plans, setPlans] = useState([]);
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { notify } = useToast();

  useEffect(() => {
    Promise.all([
      apiRequest('/journals'),
      apiRequest('/categories'),
      apiRequest('/plans'),
    ])
      .then(([jRes, cRes, pRes]) => {
        setJournals(jRes.journals || []);
        setCategories(cRes.categories || []);
        setPlans(pRes.plans || []);
      })
      .catch(() => {});
  }, []);

  const featured = journals.filter((j) => j.is_featured).slice(0, 4);
  const flagship = journals.find((j) => j.slug.includes('libra-tech')) || journals[0];

  const handleSubscribe = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    try {
      const res = await apiRequest('/newsletter', {
        method: 'POST',
        body: { email },
      });
      notify(res.message || 'Subscribed!', 'success');
      setEmail('');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      {/* ── Hero Section ──────────────────────────────────────────── */}
      <section className="relative overflow-hidden bg-navy text-white">
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-royal/30 blur-3xl" />
        <div className="pointer-events-none absolute -left-24 bottom-0 h-80 w-80 rounded-full bg-gold/15 blur-3xl" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:py-24">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-gold/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-gold">
              <Sparkles className="h-3.5 w-3.5" />
              Peer-Reviewed Digital Journal Platform
            </div>

            <h1 className="font-serif text-4xl font-bold leading-[1.12] sm:text-5xl lg:text-6xl">
              We bring <span className="text-gold">author</span> and{' '}
              <span className="text-gold">reader</span> together
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
              <span className="font-devanagari text-gold-light">माँ अक्षरा प्रकाशन</span> — Discover
              peer-reviewed research journals, inspect the free Index &amp; Contents page of every
              issue, and unlock instant view-only access in our protected online reader.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link to="/journals" className="btn-gold px-6 py-3 text-sm">
                Explore Journal Library
                <ArrowRight className="h-4 w-4" />
              </Link>
              {flagship && (
                <Link
                  to={`/journals/${flagship.slug}`}
                  className="btn-outline-gold px-6 py-3 text-sm"
                >
                  <Eye className="h-4 w-4" />
                  Preview {flagship.title}
                </Link>
              )}
            </div>

            <div className="grid grid-cols-3 gap-4 pt-6 border-t border-white/10 max-w-lg">
              <div>
                <p className="font-serif text-2xl font-bold text-gold">ISSN</p>
                <p className="text-xs text-slate-300">Indexed print &amp; digital editions</p>
              </div>
              <div>
                <p className="font-serif text-2xl font-bold text-gold">Free</p>
                <p className="text-xs text-slate-300">Index &amp; TOC preview before purchase</p>
              </div>
              <div>
                <p className="font-serif text-2xl font-bold text-gold">Secure</p>
                <p className="text-xs text-slate-300">Watermarked view-only PDF reader</p>
              </div>
            </div>
          </div>

          {/* 3D Editorial Journal Shelf */}
          <div className="lg:col-span-5 flex items-center justify-center">
            <div className="relative flex items-center justify-center [perspective:1100px] py-4">
              {journals.slice(0, 3).map((j, idx) => {
                const classes =
                  idx === 0
                    ? 'z-30 w-48 sm:w-56 translate-x-0 rotate-y-0 scale-100 shadow-2xl'
                    : idx === 1
                    ? 'z-20 w-40 sm:w-44 -ml-14 translate-y-4 rotate-[-6deg] opacity-90 shadow-xl hidden sm:block'
                    : 'z-10 w-36 sm:w-40 -ml-16 translate-y-7 rotate-[7deg] opacity-80 shadow-lg hidden sm:block';
                return (
                  <Link
                    key={j.id}
                    to={`/journals/${j.slug}`}
                    className={`relative overflow-hidden rounded-r-xl rounded-l-sm border border-gold/40 bg-navy-deep transition duration-300 hover:-translate-y-2 hover:z-40 ${classes}`}
                  >
                    {j.cover_url ? (
                      <img
                        src={j.cover_url}
                        alt={j.title}
                        className="aspect-[5/7] w-full object-cover"
                      />
                    ) : (
                      <div className="flex aspect-[5/7] w-full flex-col justify-between bg-gradient-to-br from-navy via-navy-soft to-navy-deep p-4 text-white">
                        <span className="text-[9px] font-semibold uppercase tracking-[0.18em] text-gold">
                          Maa Akshara
                        </span>
                        <span className="font-serif text-lg font-bold leading-snug line-clamp-3">
                          {j.title}
                        </span>
                        <span className="text-[10px] text-gold">
                          {j.volume} {j.issue}
                        </span>
                      </div>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ── Flagship Index Preview Spotlight ──────────────────────── */}
      {flagship && (
        <section className="border-b border-[#e2e4ea] bg-white py-14 dark:border-[#24325a] dark:bg-[#0e172e]">
          <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-2xl border-2 border-gold/40 bg-white p-2 shadow-editorial">
                <img
                  src={flagship.preview_image_url || flagship.cover_url}
                  alt={`${flagship.title} free index preview`}
                  className="w-full rounded-xl object-contain max-h-[420px]"
                />
              </div>
              <p className="mt-2.5 text-center text-xs text-slate-500 dark:text-slate-400">
                Actual free Index / Table of Contents page — pay to unlock all {flagship.page_count} pages.
              </p>
            </div>

            <div className="lg:col-span-7 space-y-4">
              <span className="inline-block rounded-full bg-gold/20 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-gold-dark dark:text-gold">
                Flagship Edition • Free Preview Available
              </span>
              <h2 className="font-serif text-3xl font-bold text-navy dark:text-white sm:text-4xl">
                {flagship.title}
              </h2>
              <p className="text-sm font-medium text-royal dark:text-blue-300">
                {flagship.subtitle}
              </p>
              <div className="flex flex-wrap gap-3 text-xs font-medium text-slate-600 dark:text-slate-300">
                {flagship.issn && (
                  <span className="rounded-lg border border-slate-200 bg-paper px-3 py-1.5 dark:border-[#24325a] dark:bg-[#121d38]">
                    ISSN: {flagship.issn}
                  </span>
                )}
                <span className="rounded-lg border border-slate-200 bg-paper px-3 py-1.5 dark:border-[#24325a] dark:bg-[#121d38]">
                  {flagship.volume}, {flagship.issue} ({flagship.publication_year})
                </span>
                <span className="rounded-lg border border-slate-200 bg-paper px-3 py-1.5 dark:border-[#24325a] dark:bg-[#121d38]">
                  {flagship.page_count} Pages
                </span>
              </div>
              <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {flagship.description}
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-3">
                <div className="flex items-baseline gap-2">
                  <span className="font-serif text-3xl font-bold text-navy dark:text-white">
                    {formatInr(flagship.price_inr)}
                  </span>
                  {Number(flagship.mrp_inr) > Number(flagship.price_inr) && (
                    <span className="text-sm text-slate-400 line-through">
                      {formatInr(flagship.mrp_inr)}
                    </span>
                  )}
                </div>
                <Link to={`/journals/${flagship.slug}`} className="btn-gold px-6 py-3">
                  <Eye className="h-4 w-4" />
                  View Free Index &amp; Unlock
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ── Featured Journals ─────────────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <h2 className="font-serif text-3xl font-bold text-navy dark:text-white">
              Featured Journals
            </h2>
            <div className="gold-rule" />
          </div>
          <Link
            to="/journals"
            className="inline-flex items-center gap-1 text-sm font-semibold text-royal hover:text-gold dark:text-gold"
          >
            View all journals
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {(featured.length ? featured : journals.slice(0, 4)).map((j) => (
            <JournalCard key={j.id} journal={j} />
          ))}
        </div>
      </section>

      {/* ── How It Works (Preview → Razorpay → Protected Reader) ─── */}
      <section className="border-y border-[#e2e4ea] bg-white py-16 dark:border-[#24325a] dark:bg-[#0e172e]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="font-serif text-3xl font-bold text-navy dark:text-white">
              Seamless &amp; Protected Reading Experience
            </h2>
            <div className="gold-rule mx-auto" />
            <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
              Every visitor can evaluate the journal contents before purchasing. Complete editions
              unlock instantaneously after server-verified Razorpay payment.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {[
              {
                icon: Eye,
                step: '01',
                title: 'Inspect Free Index Page',
                desc: 'Browse the Table of Contents, paper titles, authors, page ranges, and preview image completely free without logging in.',
              },
              {
                icon: CreditCard,
                step: '02',
                title: 'Unlock via Razorpay',
                desc: 'Pay securely per journal or activate an All-Access Pass. Every transaction is verified server-side with HMAC-SHA256 signatures.',
              },
              {
                icon: Lock,
                step: '03',
                title: 'Read in Secure Viewer',
                desc: 'Streamed via short-lived tokens into a watermarked canvas reader with download, print, copy, and direct URL protections.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.step} className="card-editorial p-6 relative overflow-hidden">
                  <span className="absolute right-5 top-3 font-serif text-5xl font-bold text-gold/15">
                    {item.step}
                  </span>
                  <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-navy text-gold">
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="font-serif text-xl font-bold text-navy dark:text-white">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Browse by Category ────────────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <h2 className="font-serif text-3xl font-bold text-navy dark:text-white">
              Research Categories
            </h2>
            <div className="gold-rule" />
          </div>
          <Link
            to="/categories"
            className="inline-flex items-center gap-1 text-sm font-semibold text-royal hover:text-gold dark:text-gold"
          >
            All categories
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/categories/${cat.slug}`}
              className="card-editorial group flex items-start gap-4 p-5 hover:-translate-y-0.5 hover:border-gold hover:shadow-editorial"
            >
              <div
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white"
                style={{ backgroundColor: cat.color || '#0b1b3a' }}
              >
                <Layers className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="font-serif text-lg font-bold text-navy group-hover:text-royal dark:text-white dark:group-hover:text-gold">
                  {cat.name}
                </h3>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                  {cat.description}
                </p>
                <p className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-gold-dark dark:text-gold">
                  <FileText className="h-3.5 w-3.5" />
                  {cat.journal_count} {cat.journal_count === 1 ? 'Journal' : 'Journals'}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ── Subscription Plans Teaser ─────────────────────────────── */}
      {plans.length > 0 && (
        <section className="bg-navy py-16 text-white">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="text-center max-w-2xl mx-auto mb-10">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
                All-Access Subscriptions
              </p>
              <h2 className="mt-2 font-serif text-3xl font-bold">
                Read Every Journal With One Scholar Pass
              </h2>
              <p className="mt-2 text-sm text-slate-300">
                Prefer reading across categories? Unlock our entire catalog with a flexible
                quarterly or annual pass — or purchase individual issues anytime.
              </p>
            </div>

            <div className="grid gap-6 md:grid-cols-2 max-w-4xl mx-auto">
              {plans.map((plan) => (
                <div
                  key={plan.id}
                  className="rounded-2xl border border-gold/35 bg-navy-soft/80 p-6 flex flex-col justify-between"
                >
                  <div>
                    <h3 className="font-serif text-2xl font-bold text-white">{plan.name}</h3>
                    <p className="mt-1 text-sm text-slate-300">{plan.description}</p>
                    <div className="mt-4 flex items-baseline gap-2">
                      <span className="font-serif text-4xl font-bold text-gold">
                        {formatInr(plan.price_inr)}
                      </span>
                      <span className="text-xs text-slate-300">/ {plan.duration_days} days</span>
                    </div>
                    <ul className="mt-5 space-y-2.5 text-sm text-slate-200">
                      {(plan.features || []).map((f, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-gold mt-0.5" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <Link to="/dashboard?tab=subscriptions" className="btn-gold mt-6 w-full">
                    Choose {plan.name}
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── About Strip & Trust Badges ────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-2 items-center">
          <div className="space-y-4">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-dark dark:text-gold">
              Maa Akshara Group of Publications
            </p>
            <h2 className="font-serif text-3xl font-bold text-navy dark:text-white">
              Trusted Academic &amp; Research Publishing
            </h2>
            <div className="gold-rule" />
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Maa Akshara Group of Publications welcomes scholars, educators, librarians, and
              researchers across India. Alongside academic books and teaching resources, our
              digital journal platform delivers verified peer-reviewed issues with transparent
              index previews and robust copyright protection.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link to="/about" className="btn-navy">
                Read Our Story
              </Link>
              <Link to="/contact" className="btn-outline">
                Publish With Us
              </Link>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {[
              { icon: ShieldCheck, title: 'Server-Verified Orders', text: 'Razorpay signature checks before activating access.' },
              { icon: Lock, title: 'Private PDF Storage', text: 'No public PDF links or raw storage URLs exposed.' },
              { icon: BookOpen, title: 'Clean Reader UX', text: 'TOC navigation, zoom, fullscreen & night mode.' },
              { icon: FileText, title: 'Transparent Preview', text: 'Every issue displays its Index page for free.' },
            ].map((b) => {
              const Icon = b.icon;
              return (
                <div key={b.title} className="card-editorial p-5">
                  <Icon className="h-6 w-6 text-gold mb-2" />
                  <h3 className="font-serif text-base font-bold text-navy dark:text-white">
                    {b.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{b.text}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Newsletter Banner ─────────────────────────────────────── */}
      <section className="border-t border-[#e2e4ea] bg-white py-16 dark:border-[#24325a] dark:bg-[#0e172e]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-14">
          {/* Books Catalog Preview */}
          <div>
            <div className="mb-8 flex items-end justify-between gap-4">
              <div>
                <h2 className="font-serif text-3xl font-bold text-navy dark:text-white">
                  Featured Books <span className="text-sm font-sans font-normal text-slate-400">(Sample)</span>
                </h2>
                <div className="gold-rule" />
              </div>
              <Link
                to="/books"
                className="inline-flex items-center gap-1 text-sm font-semibold text-royal hover:text-gold dark:text-gold"
              >
                Explore bookstore
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {SAMPLE_BOOKS.slice(0, 4).map((b) => (
                <BookCard key={b.id} book={b} />
              ))}
            </div>
          </div>

          {/* Latest Blog Preview */}
          <div>
            <div className="mb-6 flex items-end justify-between gap-4">
              <div>
                <h2 className="font-serif text-3xl font-bold text-navy dark:text-white">
                  Latest from the Blog
                </h2>
                <div className="gold-rule" />
              </div>
              <Link
                to="/blog"
                className="inline-flex items-center gap-1 text-sm font-semibold text-royal hover:text-gold dark:text-gold"
              >
                All articles
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="grid gap-5 md:grid-cols-2">
              {BLOG_POSTS.map((post) => (
                <Link
                  key={post.slug}
                  to={`/blog/${post.slug}`}
                  className="card-editorial group p-5 hover:border-gold hover:shadow-editorial"
                >
                  <span className="rounded-full bg-gold px-2.5 py-0.5 text-[10px] font-bold text-navy">
                    {post.tag}
                  </span>
                  <h3 className="mt-2 font-serif text-xl font-bold text-navy group-hover:text-royal dark:text-white dark:group-hover:text-gold">
                    {post.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{post.excerpt}</p>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="rounded-3xl bg-gradient-to-br from-navy via-navy-soft to-navy-deep px-6 py-12 text-center text-white shadow-editorial sm:px-12">
          <h2 className="font-serif text-3xl font-bold">Stay Updated on New Issues</h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-slate-300">
            Receive notifications when new journal volumes, special issues, and calls for papers
            are published.
          </p>
          <form
            onSubmit={handleSubscribe}
            className="mx-auto mt-6 flex max-w-lg flex-col gap-3 sm:flex-row"
          >
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email address"
              className="flex-1 rounded-lg border-0 bg-white px-4 py-3 text-sm text-navy placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-gold"
            />
            <button type="submit" disabled={submitting} className="btn-gold px-6 py-3 shrink-0">
              {submitting ? 'Subscribing...' : 'Subscribe'}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
