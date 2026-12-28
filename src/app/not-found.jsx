import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-dark dark:text-gold">
        404 — Page Not Found
      </p>
      <h1 className="mt-2 font-serif text-4xl font-bold text-navy dark:text-white">
        This page could not be found
      </h1>
      <p className="mt-2 max-w-md text-sm text-slate-500 dark:text-slate-400">
        Explore our peer-reviewed journal library or return to the Maa Akshara homepage.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link href="/" className="btn-gold">
          Go Home
        </Link>
        <Link href="/journals" className="btn-outline">
          Journal Library
        </Link>
      </div>
    </div>
  );
}
