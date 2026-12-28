'use client';

import { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate, useParams } from '@/lib/nextRouterCompat';
import {
  ArrowLeft,
  Lock,
  LockOpen,
  BookOpen,
  Eye,
  ShieldCheck,
  FileText,
  Calendar,
  Globe,
  CheckCircle2,
  Loader2,
  CreditCard,
  AlertCircle,
} from 'lucide-react';
import { apiRequest } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../components/Toast.jsx';
import { useCheckout } from '../components/CheckoutModal.jsx';
import { PreviewPdfCanvas } from '../components/PreviewPdfCanvas.jsx';
import { formatInr, discountPercent } from '../lib/format.js';

export function JournalDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { notify } = useToast();

  const [journal, setJournal] = useState(null);
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [zoomImg, setZoomImg] = useState(false);

  const loadJournal = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [jRes, pRes] = await Promise.all([
        apiRequest(`/journals/${encodeURIComponent(slug)}`),
        apiRequest('/plans'),
      ]);
      setJournal(jRes.journal);
      setPlans(pRes.plans || []);
    } catch (err) {
      setError(err.message || 'Journal not found.');
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    loadJournal();
  }, [loadJournal, user?.id]);

  const checkout = useCheckout({
    onSuccess: async () => {
      notify('Payment verified! Opening your complete journal...', 'success');
      await loadJournal();
      navigate(`/reader/${slug}`);
    },
    onError: (err) => {
      notify(err.message || 'Payment could not be completed.', 'error');
    },
  });

  const handleBuyJournal = () => {
    if (!user) {
      notify('Please sign in or register to purchase this journal.', 'info');
      navigate('/login', { state: { from: `/journals/${slug}` } });
      return;
    }
    checkout.startCheckout({ payment_type: 'journal', journal_id: journal.id });
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-gold" />
      </div>
    );
  }

  if (error || !journal) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <AlertCircle className="mx-auto h-12 w-12 text-rose-500 mb-3" />
        <h2 className="font-serif text-2xl font-bold text-navy dark:text-white">
          Journal unavailable
        </h2>
        <p className="mt-2 text-sm text-slate-500">{error}</p>
        <Link to="/journals" className="btn-gold mt-6">
          Back to Library
        </Link>
      </div>
    );
  }

  const off = discountPercent(journal.price_inr, journal.mrp_inr);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {checkout.modal}

      <Link
        to="/journals"
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-royal hover:text-gold dark:text-gold"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Journal Library
      </Link>

      {/* ── Top Overview Card ─────────────────────────────────────── */}
      <div className="card-editorial overflow-hidden">
        <div className="grid gap-8 p-6 sm:p-8 lg:grid-cols-12">
          {/* Cover */}
          <div className="lg:col-span-3 flex flex-col items-center">
            <div className="w-full max-w-[260px] overflow-hidden rounded-xl border-2 border-gold/35 shadow-editorial bg-navy">
              {journal.cover_url ? (
                <img
                  src={journal.cover_url}
                  alt={journal.title}
                  className="aspect-[5/7] w-full object-cover"
                />
              ) : (
                <div className="aspect-[5/7] flex flex-col justify-between p-5 text-white">
                  <span className="text-[10px] tracking-[0.2em] text-gold">MAA AKSHARA</span>
                  <h3 className="font-serif text-xl font-bold">{journal.title}</h3>
                  <span className="text-xs text-slate-300">{journal.volume} {journal.issue}</span>
                </div>
              )}
            </div>
            <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <Eye className="h-3.5 w-3.5 text-gold" />
              {journal.views_count || 0} catalog views
            </p>
          </div>

          {/* Info */}
          <div className="lg:col-span-5 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-navy/10 px-3 py-1 text-xs font-semibold text-navy dark:bg-gold/20 dark:text-gold">
                {journal.category?.name || 'Academic Journal'}
              </span>
              {journal.has_access ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-1 text-xs font-semibold text-white">
                  <LockOpen className="h-3 w-3" />
                  Unlocked ({journal.access_source})
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-gold/25 px-3 py-1 text-xs font-semibold text-gold-dark dark:text-gold">
                  <Eye className="h-3 w-3" />
                  Free Index Preview Only
                </span>
              )}
            </div>

            <h1 className="font-serif text-3xl font-bold text-navy dark:text-white sm:text-4xl">
              {journal.title}
            </h1>
            {journal.subtitle && (
              <p className="text-sm font-medium text-royal dark:text-blue-300">{journal.subtitle}</p>
            )}

            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {journal.description}
            </p>

            <div className="grid grid-cols-2 gap-3 pt-2 text-xs">
              {journal.issn && (
                <div className="rounded-xl border border-slate-200 bg-paper p-3 dark:border-[#24325a] dark:bg-[#0d162c]">
                  <span className="block text-slate-400 uppercase tracking-wider text-[10px]">
                    ISSN
                  </span>
                  <span className="mt-0.5 block font-semibold text-navy dark:text-white">
                    {journal.issn}
                  </span>
                </div>
              )}
              <div className="rounded-xl border border-slate-200 bg-paper p-3 dark:border-[#24325a] dark:bg-[#0d162c]">
                <span className="block text-slate-400 uppercase tracking-wider text-[10px]">
                  Volume / Issue
                </span>
                <span className="mt-0.5 block font-semibold text-navy dark:text-white">
                  {journal.volume} {journal.issue}
                </span>
              </div>
              <div className="rounded-xl border border-slate-200 bg-paper p-3 dark:border-[#24325a] dark:bg-[#0d162c]">
                <span className="flex items-center gap-1 text-slate-400 uppercase tracking-wider text-[10px]">
                  <Calendar className="h-3 w-3" /> Year
                </span>
                <span className="mt-0.5 block font-semibold text-navy dark:text-white">
                  {journal.publication_year}
                </span>
              </div>
              <div className="rounded-xl border border-slate-200 bg-paper p-3 dark:border-[#24325a] dark:bg-[#0d162c]">
                <span className="flex items-center gap-1 text-slate-400 uppercase tracking-wider text-[10px]">
                  <FileText className="h-3 w-3" /> Extent
                </span>
                <span className="mt-0.5 block font-semibold text-navy dark:text-white">
                  {journal.page_count || 'Full'} Pages
                </span>
              </div>
              <div className="rounded-xl border border-slate-200 bg-paper p-3 dark:border-[#24325a] dark:bg-[#0d162c] col-span-2">
                <span className="flex items-center gap-1 text-slate-400 uppercase tracking-wider text-[10px]">
                  <Globe className="h-3 w-3" /> Language &amp; Publisher
                </span>
                <span className="mt-0.5 block font-semibold text-navy dark:text-white">
                  {journal.language} • {journal.publisher}
                </span>
              </div>
            </div>
          </div>

          {/* Purchase / Access Action Card */}
          <div className="lg:col-span-4">
            <div className="rounded-2xl border-2 border-gold/45 bg-gradient-to-b from-paper to-white p-6 dark:from-[#0f1a33] dark:to-[#121d38] space-y-4">
              {journal.has_access ? (
                <>
                  <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-semibold text-sm">
                    <CheckCircle2 className="h-5 w-5" />
                    Full journal access active
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Your account is authorized ({journal.access_source}). Open the complete issue
                    inside our secure, watermarked view-only PDF reader.
                  </p>
                  <Link
                    to={`/reader/${journal.slug}`}
                    className="btn-gold w-full py-3 text-sm"
                  >
                    <BookOpen className="h-4 w-4" />
                    Open Secure Reader
                  </Link>
                </>
              ) : (
                <>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold-dark dark:text-gold">
                      Unlock Complete Issue
                    </p>
                    <div className="mt-1 flex items-baseline gap-2.5">
                      <span className="font-serif text-4xl font-bold text-navy dark:text-white">
                        {formatInr(journal.price_inr)}
                      </span>
                      {off > 0 && (
                        <>
                          <span className="text-sm text-slate-400 line-through">
                            {formatInr(journal.mrp_inr)}
                          </span>
                          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                            Save {off}%
                          </span>
                        </>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      One-time payment • Instant automated activation
                    </p>
                  </div>

                  <button
                    onClick={handleBuyJournal}
                    disabled={checkout.busy}
                    className="btn-gold w-full py-3.5 text-sm shadow-gold"
                  >
                    {checkout.busy ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <CreditCard className="h-4 w-4" />
                    )}
                    Pay {formatInr(journal.price_inr)} &amp; Read Full Journal
                  </button>

                  {plans.length > 0 && (
                    <div className="rounded-xl border border-slate-200 bg-white/80 p-3 text-xs dark:border-[#24325a] dark:bg-[#0d162c]">
                      <p className="font-semibold text-navy dark:text-white">
                        Want access to every journal?
                      </p>
                      <p className="mt-0.5 text-slate-500 dark:text-slate-400">
                        Scholar Passes start at {formatInr(plans[0].price_inr)} /{' '}
                        {plans[0].duration_days} days.
                      </p>
                      <Link
                        to="/dashboard?tab=subscriptions"
                        className="mt-1.5 inline-block font-semibold text-royal hover:text-gold dark:text-gold"
                      >
                        View Subscription Plans →
                      </Link>
                    </div>
                  )}
                </>
              )}

              <ul className="space-y-2 border-t border-slate-200 pt-4 text-xs text-slate-600 dark:border-[#24325a] dark:text-slate-300">
                <li className="flex items-start gap-2">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600 mt-0.5" />
                  Razorpay verified checkout with instant receipt
                </li>
                <li className="flex items-start gap-2">
                  <Lock className="h-4 w-4 shrink-0 text-gold mt-0.5" />
                  View-only protected reader (no download/print URL)
                </li>
                <li className="flex items-start gap-2">
                  <Eye className="h-4 w-4 shrink-0 text-royal dark:text-blue-400 mt-0.5" />
                  Index / Preview page below is always free
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* ── Free Index / Preview Page Section ─────────────────────── */}
      <section className="mt-10 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-gold-dark dark:text-gold">
              <Eye className="h-3.5 w-3.5" />
              Free Public Preview
            </span>
            <h2 className="mt-1 font-serif text-3xl font-bold text-navy dark:text-white">
              Index &amp; Table of Contents
            </h2>
            <div className="gold-rule" />
          </div>
          {!journal.has_access && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-600 dark:border-[#24325a] dark:bg-[#121d38] dark:text-slate-300">
              <Lock className="h-3.5 w-3.5 text-gold" />
              Full papers are locked until purchase
            </span>
          )}
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Structured TOC Table */}
          <div
            className={
              journal.preview_image_url || journal.has_preview_pdf
                ? 'lg:col-span-7'
                : 'lg:col-span-12'
            }
          >
            <div className="card-editorial overflow-hidden">
              <div className="bg-navy px-5 py-3.5 text-white flex items-center justify-between">
                <h3 className="font-serif text-base font-semibold">Contents ({journal.toc?.length || 0} Papers)</h3>
                <span className="text-xs text-gold">Free to inspect</span>
              </div>

              {journal.toc?.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 bg-paper text-xs uppercase tracking-wider text-slate-500 dark:border-[#24325a] dark:bg-[#0d162c] dark:text-slate-400">
                        <th className="px-4 py-3 w-12">#</th>
                        <th className="px-4 py-3">Research Paper Title &amp; Author(s)</th>
                        <th className="px-4 py-3 w-28 text-right">Pages</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-[#24325a]">
                      {journal.toc.map((item) => (
                        <tr
                          key={item.id || item.serial_no}
                          className="hover:bg-paper/70 dark:hover:bg-[#182546]"
                        >
                          <td className="px-4 py-3.5 align-top font-semibold text-navy dark:text-gold">
                            {item.serial_no}
                          </td>
                          <td className="px-4 py-3.5">
                            <p className="font-medium text-navy dark:text-white leading-snug">
                              {item.title}
                            </p>
                            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                              {item.authors}
                            </p>
                            {item.abstract && (
                              <p className="mt-1 text-xs text-slate-400 italic line-clamp-2">
                                {item.abstract}
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-3.5 align-top text-right font-mono text-xs font-semibold text-slate-600 dark:text-slate-300">
                            {item.page_range}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="p-8 text-center text-sm text-slate-500">
                  Index details are being finalized by the editorial team.
                </div>
              )}

              {/* Locked Full Content Banner */}
              {!journal.has_access && (
                <div className="border-t border-gold/30 bg-navy p-6 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold/20 text-gold">
                      <Lock className="h-5 w-5" />
                    </div>
                    <div>
                      <h4 className="font-serif text-lg font-bold">
                        Unlock all {journal.page_count || ''} pages of {journal.title}
                      </h4>
                      <p className="text-xs text-slate-300">
                        Only the Index/Preview page is available for free. Pay once to read every
                        paper in full inside our protected browser reader.
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={handleBuyJournal}
                    disabled={checkout.busy}
                    className="btn-gold shrink-0 px-5 py-2.5"
                  >
                    Unlock for {formatInr(journal.price_inr)}
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Authentic Scanned Index Image OR Auto-Extracted Single-Page Preview PDF */}
          {(journal.preview_image_url || journal.has_preview_pdf) && (
            <div className="lg:col-span-5">
              <div className="card-editorial p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Index Preview Sheet (Free Page Only)
                  </span>
                  {journal.preview_image_url && (
                    <button
                      onClick={() => setZoomImg(true)}
                      className="text-xs font-semibold text-royal hover:text-gold dark:text-gold"
                    >
                      Enlarge View
                    </button>
                  )}
                </div>
                {journal.preview_image_url ? (
                  <button
                    type="button"
                    onClick={() => setZoomImg(true)}
                    className="block w-full overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-[#24325a]"
                  >
                    <img
                      src={journal.preview_image_url}
                      alt={`${journal.title} official contents page`}
                      className="w-full object-contain protected-surface"
                      onContextMenu={(e) => e.preventDefault()}
                      draggable={false}
                    />
                  </button>
                ) : (
                  <PreviewPdfCanvas slug={journal.slug} title={journal.title} />
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Enlarged Preview Modal */}
      {zoomImg && (
        <div
          onClick={() => setZoomImg(false)}
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[92vh] max-w-3xl overflow-auto rounded-2xl bg-white p-3 shadow-2xl"
          >
            <button
              onClick={() => setZoomImg(false)}
              className="sticky top-2 float-right rounded-full bg-navy px-3 py-1 text-xs font-semibold text-white"
            >
              Close
            </button>
            <img
              src={journal.preview_image_url}
              alt="Enlarged index preview"
              className="w-full rounded-lg protected-surface"
              onContextMenu={(e) => e.preventDefault()}
              draggable={false}
            />
          </div>
        </div>
      )}
    </div>
  );
}
