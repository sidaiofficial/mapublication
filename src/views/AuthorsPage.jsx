'use client';

import { Link, useParams } from '@/lib/nextRouterCompat';
import { ArrowLeft, BookOpen } from 'lucide-react';
import { SAMPLE_AUTHORS, SAMPLE_BOOKS } from '../data/catalog.js';
import { BookCard } from './BooksPage.jsx';

export function AuthorsPage() {
  const { id } = useParams();

  if (id) {
    const author = SAMPLE_AUTHORS.find((a) => String(a.id) === String(id) || a.slug === id);
    if (!author) {
      return (
        <div className="mx-auto max-w-xl px-4 py-20 text-center">
          <h1 className="font-serif text-2xl font-bold text-navy dark:text-white">Author not found</h1>
          <Link to="/authors" className="btn-gold mt-5">Back to Authors</Link>
        </div>
      );
    }
    const books = SAMPLE_BOOKS.filter((b) => b.authorId === author.id);

    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <Link to="/authors" className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-royal hover:text-gold dark:text-gold">
          <ArrowLeft className="h-4 w-4" />
          All Authors
        </Link>

        <div className="card-editorial mb-10 flex flex-col items-center gap-6 p-8 sm:flex-row sm:items-start">
          <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-full bg-navy font-serif text-3xl font-bold text-gold shadow-md">
            {author.initials}
          </div>
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-gold-dark dark:text-gold">
              {author.role}
            </span>
            <h1 className="mt-1 font-serif text-3xl font-bold text-navy dark:text-white">
              {author.name}
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {author.bio}
            </p>
          </div>
        </div>

        <h2 className="font-serif text-2xl font-bold text-navy dark:text-white">
          Books by {author.name}
        </h2>
        <div className="gold-rule mb-6" />
        <div className="grid gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {books.map((book) => (
            <BookCard key={book.id} book={book} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="mb-8 rounded-2xl bg-navy px-6 py-10 text-white sm:px-10">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">Contributors</p>
        <h1 className="mt-2 font-serif text-3xl font-bold sm:text-4xl">Authors</h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-300">
          Meet the authors, educators, and researchers contributing to Maa Akshara Publications.
        </p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {SAMPLE_AUTHORS.map((a) => {
          const count = SAMPLE_BOOKS.filter((b) => b.authorId === a.id).length;
          return (
            <Link
              key={a.id}
              to={`/authors/${a.id}`}
              className="card-editorial group flex flex-col items-center p-6 text-center hover:-translate-y-1 hover:border-gold hover:shadow-editorial"
            >
              <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-navy font-serif text-2xl font-bold text-gold transition group-hover:scale-105">
                {a.initials}
              </div>
              <h2 className="font-serif text-xl font-bold text-navy group-hover:text-royal dark:text-white dark:group-hover:text-gold">
                {a.name}
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{a.role}</p>
              <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-gold-dark dark:text-gold">
                <BookOpen className="h-3.5 w-3.5" />
                {count} Sample Titles
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
