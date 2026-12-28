'use client';

import { useState } from 'react';
import { Link, useParams } from '@/lib/nextRouterCompat';
import { Calendar, ArrowLeft, ArrowRight, HelpCircle, Search } from 'lucide-react';
import { BLOG_POSTS, FAQ_ITEMS } from '../data/catalog.js';

export function BlogPage() {
  const { slug } = useParams();

  if (slug) {
    const post = BLOG_POSTS.find((p) => p.slug === slug);
    if (!post) {
      return (
        <div className="mx-auto max-w-xl px-4 py-20 text-center">
          <h1 className="font-serif text-2xl font-bold text-navy dark:text-white">Article not found</h1>
          <Link to="/blog" className="btn-gold mt-5">All Articles</Link>
        </div>
      );
    }
    return (
      <article className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <Link to="/blog" className="mb-6 inline-flex items-center gap-1.5 text-sm text-royal hover:text-gold dark:text-gold">
          <ArrowLeft className="h-4 w-4" />
          All Blog Articles
        </Link>
        <div className="card-editorial p-8 space-y-4">
          <div className="flex items-center gap-3">
            <span className="rounded-full bg-gold px-3 py-0.5 text-xs font-bold text-navy">
              {post.tag}
            </span>
            <span className="text-xs text-slate-400">{post.date}</span>
          </div>
          <h1 className="font-serif text-3xl font-bold text-navy dark:text-white sm:text-4xl">
            {post.title}
          </h1>
          <div className="gold-rule" />
          <div className="space-y-4 pt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {post.body.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
        </div>
      </article>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="mb-8 rounded-2xl bg-navy px-6 py-10 text-white sm:px-10">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">Editorial Notes</p>
        <h1 className="mt-2 font-serif text-3xl font-bold sm:text-4xl">Blog</h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-300">
          Updates, articles, and insights from Maa Akshara Publications.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {BLOG_POSTS.map((post) => (
          <Link
            key={post.slug}
            to={`/blog/${post.slug}`}
            className="card-editorial group flex flex-col justify-between p-6 hover:-translate-y-1 hover:border-gold hover:shadow-editorial"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-gold px-2.5 py-0.5 text-[11px] font-bold text-navy">
                  {post.tag}
                </span>
                <span className="text-xs text-slate-400">{post.date}</span>
              </div>
              <h2 className="mt-3 font-serif text-2xl font-bold text-navy group-hover:text-royal dark:text-white dark:group-hover:text-gold">
                {post.title}
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{post.excerpt}</p>
            </div>
            <span className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-royal group-hover:text-gold dark:text-gold">
              Read article <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}

export function EventsPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="mb-8 rounded-2xl bg-navy px-6 py-10 text-white sm:px-10">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">Gatherings</p>
        <h1 className="mt-2 font-serif text-3xl font-bold sm:text-4xl">Events</h1>
      </div>

      <div className="card-editorial py-16 px-6 text-center space-y-3">
        <Calendar className="mx-auto h-12 w-12 text-gold" />
        <h2 className="font-serif text-2xl font-bold text-navy dark:text-white">
          No upcoming events have been announced
        </h2>
        <p className="mx-auto max-w-md text-sm text-slate-500">
          Book fairs, author meets, and journal launch events will appear here. Subscribe to the
          newsletter on the Home page to be notified first.
        </p>
        <Link to="/contact" className="btn-gold mt-3 inline-flex">
          Invite Us to an Event
        </Link>
      </div>
    </div>
  );
}

export function FaqPage() {
  const [query, setQuery] = useState('');
  const filtered = FAQ_ITEMS.filter((f) =>
    `${f.category} ${f.q} ${f.a}`.toLowerCase().includes(query.trim().toLowerCase())
  );

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="mb-8 rounded-2xl bg-navy px-6 py-10 text-white sm:px-10">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">Help Center</p>
        <h1 className="mt-2 font-serif text-3xl font-bold sm:text-4xl">
          Frequently Asked Questions
        </h1>
      </div>

      <div className="relative mb-6">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search questions..."
          className="input-field pl-10"
        />
      </div>

      <div className="space-y-3">
        {filtered.map((item) => (
          <div key={item.q} className="card-editorial p-5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-gold-dark dark:text-gold">
              {item.category}
            </span>
            <h2 className="mt-1 flex items-start gap-2 font-serif text-lg font-bold text-navy dark:text-white">
              <HelpCircle className="h-5 w-5 shrink-0 text-gold mt-0.5" />
              {item.q}
            </h2>
            <p className="mt-2 pl-7 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {item.a}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
