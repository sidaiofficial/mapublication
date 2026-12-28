'use client';

import { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from '@/lib/nextRouterCompat';
import { Search, SlidersHorizontal, Loader2, BookX } from 'lucide-react';
import { apiRequest } from '../lib/api.js';
import { JournalCard } from '../components/JournalCard.jsx';

export function LibraryPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [journals, setJournals] = useState([]);
  const [categories, setCategories] = useState([]);
  const [years, setYears] = useState([]);
  const [loading, setLoading] = useState(true);

  const q = searchParams.get('q') || '';
  const category = searchParams.get('category') || '';
  const year = searchParams.get('year') || '';
  const sort = searchParams.get('sort') || 'newest';

  const [queryInput, setQueryInput] = useState(q);

  useEffect(() => {
    setQueryInput(q);
  }, [q]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q) params.set('q', q);
      if (category) params.set('category', category);
      if (year) params.set('year', year);
      if (sort) params.set('sort', sort);

      const [jRes, cRes] = await Promise.all([
        apiRequest(`/journals?${params.toString()}`),
        apiRequest('/categories'),
      ]);
      setJournals(jRes.journals || []);
      setYears(jRes.years || []);
      setCategories(cRes.categories || []);
    } catch {
      setJournals([]);
    } finally {
      setLoading(false);
    }
  }, [q, category, year, sort]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next);
  };

  const handleSearch = (e) => {
    e.preventDefault();
    updateParam('q', queryInput.trim());
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      {/* Header Banner */}
      <div className="mb-8 rounded-2xl bg-navy px-6 py-10 text-white sm:px-10">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
          Academic Catalog
        </p>
        <h1 className="mt-2 font-serif text-3xl font-bold sm:text-4xl">Journal Library</h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-300">
          Browse peer-reviewed journals published by Maa Akshara Publications. Every issue includes
          a free Index/Preview page — unlock complete editions in our secure view-only reader.
        </p>
      </div>

      {/* Filters Toolbar */}
      <div className="card-editorial mb-6 p-4 space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <form onSubmit={handleSearch} className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              placeholder="Search title, ISSN, keyword, volume..."
              className="input-field pl-10"
            />
          </form>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Filter:
            </div>
            <select
              value={year}
              onChange={(e) => updateParam('year', e.target.value)}
              className="input-field w-auto py-2"
            >
              <option value="">All Years</option>
              {years.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>

            <select
              value={sort}
              onChange={(e) => updateParam('sort', e.target.value)}
              className="input-field w-auto py-2"
            >
              <option value="newest">Newest First</option>
              <option value="popular">Most Viewed</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="title">Title (A–Z)</option>
            </select>
          </div>
        </div>

        {/* Category Chips */}
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => updateParam('category', '')}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              !category
                ? 'bg-navy text-gold dark:bg-gold dark:text-navy'
                : 'border border-slate-200 bg-paper text-slate-600 hover:border-gold dark:border-[#24325a] dark:bg-[#0d162c] dark:text-slate-300'
            }`}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => updateParam('category', cat.slug)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                category === cat.slug
                  ? 'bg-navy text-gold dark:bg-gold dark:text-navy'
                  : 'border border-slate-200 bg-paper text-slate-600 hover:border-gold dark:border-[#24325a] dark:bg-[#0d162c] dark:text-slate-300'
              }`}
            >
              {cat.name} ({cat.journal_count})
            </button>
          ))}
        </div>
      </div>

      {/* Results Count */}
      <p className="mb-4 text-sm text-slate-500 dark:text-slate-400">
        Showing <strong className="text-navy dark:text-white">{journals.length}</strong>{' '}
        {journals.length === 1 ? 'journal' : 'journals'}
        {q ? ` for "${q}"` : ''}
      </p>

      {loading ? (
        <div className="flex min-h-[300px] items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-gold" />
        </div>
      ) : journals.length === 0 ? (
        <div className="card-editorial flex flex-col items-center justify-center py-16 text-center px-6">
          <BookX className="h-12 w-12 text-slate-400 mb-3" />
          <h3 className="font-serif text-xl font-bold text-navy dark:text-white">
            No matching journals found
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Try clearing your search filter or exploring another research category.
          </p>
          <button
            onClick={() => setSearchParams({})}
            className="btn-gold mt-4"
          >
            Reset Filters
          </button>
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
