'use client';

import { Link } from '@/lib/nextRouterCompat';
import { LockOpen, Eye, FileText, BookOpen } from 'lucide-react';
import { formatInr, discountPercent } from '../lib/format.js';

export function JournalCard({ journal }) {
  const off = discountPercent(journal.price_inr, journal.mrp_inr);

  return (
    <div className="card-editorial group flex flex-col overflow-hidden hover:-translate-y-1 hover:shadow-editorial">
      <Link to={`/journals/${journal.slug}`} className="relative block aspect-[5/7] overflow-hidden bg-navy">
        {journal.cover_url ? (
          <img
            src={journal.cover_url}
            alt={journal.title}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full flex-col justify-between bg-gradient-to-br from-navy via-navy-soft to-navy-deep p-5 text-white">
            <span className="text-[10px] tracking-[0.2em] text-gold">MAA AKSHARA</span>
            <div>
              <h3 className="font-serif text-xl font-bold leading-snug">{journal.title}</h3>
              <p className="mt-1 text-xs text-slate-300 line-clamp-2">{journal.subtitle}</p>
            </div>
            <span className="text-[11px] text-gold">{journal.volume} {journal.issue}</span>
          </div>
        )}

        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {journal.has_access ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-semibold text-white shadow">
              <LockOpen className="h-3 w-3" />
              Unlocked
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-gold px-2.5 py-0.5 text-[11px] font-semibold text-navy shadow">
              <Eye className="h-3 w-3" />
              Free Index
            </span>
          )}
        </div>

        {journal.is_featured && (
          <span className="absolute right-3 top-3 rounded-full bg-navy/85 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-gold backdrop-blur">
            Featured
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-royal dark:text-gold">
          <span className="truncate">{journal.category?.name || 'Research Journal'}</span>
          <span className="shrink-0 text-slate-400">{journal.publication_year}</span>
        </div>

        <Link to={`/journals/${journal.slug}`} className="mt-1.5">
          <h3 className="font-serif text-lg font-bold leading-snug text-navy transition group-hover:text-royal dark:text-white dark:group-hover:text-gold line-clamp-1">
            {journal.title}
          </h3>
        </Link>

        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
          {journal.subtitle || journal.description}
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
          {(journal.volume || journal.issue) && (
            <span>
              {journal.volume} {journal.issue}
            </span>
          )}
          {journal.page_count > 0 && (
            <span className="inline-flex items-center gap-1">
              <FileText className="h-3 w-3" />
              {journal.page_count} pp
            </span>
          )}
        </div>

        <div className="mt-auto pt-4 flex items-center justify-between gap-2 border-t border-slate-100 dark:border-[#24325a]">
          <div className="flex items-baseline gap-1.5">
            <span className="text-lg font-bold text-navy dark:text-white">
              {formatInr(journal.price_inr)}
            </span>
            {off > 0 && (
              <>
                <span className="text-xs text-slate-400 line-through">
                  {formatInr(journal.mrp_inr)}
                </span>
                <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                  {off}% off
                </span>
              </>
            )}
          </div>

          <Link
            to={journal.has_access ? `/reader/${journal.slug}` : `/journals/${journal.slug}`}
            className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              journal.has_access
                ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                : 'bg-navy text-white hover:bg-navy-soft dark:bg-gold dark:text-navy dark:hover:bg-gold-light'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            {journal.has_access ? 'Read' : 'Preview'}
          </Link>
        </div>
      </div>
    </div>
  );
}
