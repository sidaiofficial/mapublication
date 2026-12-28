'use client';

import { useEffect, useState } from 'react';
import { Link, useParams } from '@/lib/nextRouterCompat';
import { Layers, ArrowLeft, ArrowRight, FileText, Loader2 } from 'lucide-react';
import { apiRequest } from '../lib/api.js';
import { JournalCard } from '../components/JournalCard.jsx';

export function CategoriesPage() {
  const { slug } = useParams();
  const [categories, setCategories] = useState([]);
  const [journals, setJournals] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const reqs = [apiRequest('/categories')];
    if (slug) reqs.push(apiRequest(`/journals?category=${encodeURIComponent(slug)}`));

    Promise.all(reqs)
      .then(([cRes, jRes]) => {
        setCategories(cRes.categories || []);
        setJournals(jRes?.journals || []);
      })
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-gold" />
      </div>
    );
  }

  if (slug) {
    const activeCat = categories.find((c) => c.slug === slug);
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <Link
          to="/categories"
          className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-royal hover:text-gold dark:text-gold"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to all categories
        </Link>

        <div
          className="mb-8 rounded-2xl px-6 py-10 text-white sm:px-10"
          style={{ backgroundColor: activeCat?.color || '#0b1b3a' }}
        >
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-light">
            Research Category
          </p>
          <h1 className="mt-2 font-serif text-3xl font-bold sm:text-4xl">
            {activeCat?.name || 'Category'}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-white/85">
            {activeCat?.description || 'Explore peer-reviewed journals in this subject area.'}
          </p>
        </div>

        {journals.length === 0 ? (
          <div className="card-editorial py-14 text-center">
            <p className="text-slate-500">No published journals in this category yet.</p>
            <Link to="/journals" className="btn-gold mt-4">
              Browse Full Library
            </Link>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {journals.map((j) => (
              <JournalCard key={j.id} journal={j} />
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="mb-10 rounded-2xl bg-navy px-6 py-10 text-white sm:px-10">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
          Academic Disciplines
        </p>
        <h1 className="mt-2 font-serif text-3xl font-bold sm:text-4xl">Journal Categories</h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-300">
          Explore scholarly issues organized by discipline — from Library &amp; Information Science
          and Education to AI in Research and Humanities.
        </p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((cat) => (
          <Link
            key={cat.id}
            to={`/categories/${cat.slug}`}
            className="card-editorial group flex flex-col justify-between p-6 hover:-translate-y-1 hover:border-gold hover:shadow-editorial"
          >
            <div>
              <div
                className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl text-white"
                style={{ backgroundColor: cat.color || '#0b1b3a' }}
              >
                <Layers className="h-6 w-6" />
              </div>
              <h2 className="font-serif text-2xl font-bold text-navy group-hover:text-royal dark:text-white dark:group-hover:text-gold">
                {cat.name}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {cat.description}
              </p>
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-[#24325a]">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-gold-dark dark:text-gold">
                <FileText className="h-4 w-4" />
                {cat.journal_count} {cat.journal_count === 1 ? 'Journal' : 'Journals'}
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-navy group-hover:text-royal dark:text-slate-200 dark:group-hover:text-gold">
                Explore <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
