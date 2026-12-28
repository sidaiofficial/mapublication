'use client';

import { useEffect, useState, useCallback } from 'react';
import { Link } from '@/lib/nextRouterCompat';
import {
  BarChart3,
  BookOpen,
  Layers,
  Users,
  CreditCard,
  Crown,
  Mail,
  Plus,
  Edit3,
  Trash2,
  Download,
  Loader2,
  ShieldCheck,
  X,
  Upload,
  CheckCircle2,
  Ban,
  Eye,
  ExternalLink,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { apiRequest, getStoredToken, resolveApiPath } from '../lib/api.js';
import { useToast } from '../components/Toast.jsx';
import { formatInr, formatPaise, formatDate, formatDateTime } from '../lib/format.js';

const SIDEBAR_TABS = [
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'journals', label: 'Journals & PDFs', icon: BookOpen },
  { id: 'categories', label: 'Categories', icon: Layers },
  { id: 'users', label: 'Users & Access', icon: Users },
  { id: 'payments', label: 'Payments', icon: CreditCard },
  { id: 'subscriptions', label: 'Subscriptions', icon: Crown },
  { id: 'messages', label: 'Enquiries', icon: Mail },
];

const EMPTY_JOURNAL_FORM = {
  id: '',
  title: '',
  subtitle: '',
  description: '',
  issn: '',
  volume: 'Vol. 1',
  issue: 'Issue 1',
  publication_year: new Date().getFullYear(),
  page_count: 50,
  language: 'English',
  publisher: 'Maa Akshara Group of Publications',
  price_inr: 99,
  mrp_inr: 199,
  preview_page: 1,
  category_id: '',
  cover_url: '',
  preview_image_url: '',
  is_featured: false,
  is_published: true,
  toc: [{ serial_no: 1, title: '', authors: '', page_range: '01–10', start_page: 3 }],
};

export function AdminPage() {
  const { notify } = useToast();
  const [tab, setTab] = useState('analytics');
  const [loading, setLoading] = useState(true);

  const [analytics, setAnalytics] = useState(null);
  const [journals, setJournals] = useState([]);
  const [categories, setCategories] = useState([]);
  const [users, setUsers] = useState([]);
  const [payments, setPayments] = useState([]);
  const [subsData, setSubsData] = useState({ plans: [], subscriptions: [] });
  const [messages, setMessages] = useState([]);

  // Journal editor modal
  const [journalModal, setJournalModal] = useState(false);
  const [jForm, setJForm] = useState(EMPTY_JOURNAL_FORM);
  const [jFiles, setJFiles] = useState({
    full_pdf: null,
    preview_pdf: null,
    cover_image: null,
    preview_image: null,
  });
  const [saving, setSaving] = useState(false);

  // Category modal
  const [catForm, setCatForm] = useState({ id: '', name: '', description: '', color: '#1d4ed8', sort_order: 0 });
  const [catModal, setCatModal] = useState(false);

  // Plan modal
  const [planForm, setPlanForm] = useState({ id: '', name: '', description: '', duration_days: 90, price_inr: 299, is_active: true, featuresText: '' });
  const [planModal, setPlanModal] = useState(false);

  // Manual access modal
  const [accessUser, setAccessUser] = useState(null);

  const loadTab = useCallback(
    async (target = tab) => {
      setLoading(true);
      try {
        if (target === 'analytics') {
          const res = await apiRequest('/admin/analytics');
          setAnalytics(res);
        } else if (target === 'journals') {
          const [jRes, cRes] = await Promise.all([
            apiRequest('/admin/journals'),
            apiRequest('/categories'),
          ]);
          setJournals(jRes.journals || []);
          setCategories(cRes.categories || []);
        } else if (target === 'categories') {
          const cRes = await apiRequest('/categories');
          setCategories(cRes.categories || []);
        } else if (target === 'users') {
          const [uRes, jRes] = await Promise.all([
            apiRequest('/admin/users'),
            apiRequest('/admin/journals'),
          ]);
          setUsers(uRes.users || []);
          setJournals(jRes.journals || []);
        } else if (target === 'payments') {
          const pRes = await apiRequest('/admin/payments');
          setPayments(pRes.payments || []);
        } else if (target === 'subscriptions') {
          const sRes = await apiRequest('/admin/subscriptions');
          setSubsData(sRes);
        } else if (target === 'messages') {
          const mRes = await apiRequest('/admin/messages');
          setMessages(mRes.messages || []);
        }
      } catch (err) {
        notify(err.message || 'Failed to load admin data.', 'error');
      } finally {
        setLoading(false);
      }
    },
    [tab, notify]
  );

  useEffect(() => {
    loadTab(tab);
  }, [tab, loadTab]);

  // ── Journal Save (Multipart Upload) ────────────────────────────────
  const openNewJournal = () => {
    setJForm({ ...EMPTY_JOURNAL_FORM, category_id: categories[0]?.id || '' });
    setJFiles({ full_pdf: null, preview_pdf: null, cover_image: null, preview_image: null });
    setJournalModal(true);
  };

  const openEditJournal = (j) => {
    setJForm({
      id: j.id,
      title: j.title || '',
      subtitle: j.subtitle || '',
      description: j.description || '',
      issn: j.issn || '',
      volume: j.volume || '',
      issue: j.issue || '',
      publication_year: j.publication_year || new Date().getFullYear(),
      page_count: j.page_count || 0,
      language: j.language || 'English',
      publisher: j.publisher || 'Maa Akshara Group of Publications',
      price_inr: j.price_inr ?? 99,
      mrp_inr: j.mrp_inr ?? 199,
      preview_page: 1,
      category_id: j.category_id || '',
      cover_url: j.cover_url || '',
      preview_image_url: j.preview_image_url || '',
      is_featured: Boolean(j.is_featured),
      is_published: Boolean(j.is_published),
      toc: j.toc?.length
        ? j.toc.map((t, i) => ({
            serial_no: t.serial_no || i + 1,
            title: t.title || '',
            authors: t.authors || '',
            page_range: t.page_range || '',
            start_page: t.start_page || 3,
          }))
        : [{ serial_no: 1, title: '', authors: '', page_range: '01–10', start_page: 3 }],
    });
    setJFiles({ full_pdf: null, preview_pdf: null, cover_image: null, preview_image: null });
    setJournalModal(true);
  };

  const saveJournal = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      const priceNum = Math.max(0, Number(jForm.price_inr) || 0);
      const mrpNum = Number(jForm.mrp_inr) > 0 ? Math.max(Number(jForm.mrp_inr), priceNum) : priceNum;
      Object.entries({ ...jForm, price_inr: priceNum, mrp_inr: mrpNum }).forEach(([k, v]) => {
        if (k === 'id' || k === 'toc') return;
        fd.append(k, String(v ?? ''));
      });
      const cleanToc = (jForm.toc || [])
        .filter((t) => t.title.trim())
        .map((t, i) => ({ ...t, serial_no: i + 1 }));
      fd.append('toc', JSON.stringify(cleanToc));

      if (jFiles.full_pdf) fd.append('full_pdf', jFiles.full_pdf);
      if (jFiles.preview_pdf) fd.append('preview_pdf', jFiles.preview_pdf);
      if (jFiles.cover_image) fd.append('cover_image', jFiles.cover_image);
      if (jFiles.preview_image) fd.append('preview_image', jFiles.preview_image);

      if (jForm.id) {
        await apiRequest(`/admin/journals/${jForm.id}`, { method: 'PUT', body: fd });
        notify('Journal updated successfully.', 'success');
      } else {
        await apiRequest('/admin/journals', { method: 'POST', body: fd });
        notify('Journal published successfully.', 'success');
      }
      setJournalModal(false);
      loadTab('journals');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const deleteJournal = async (j) => {
    if (!window.confirm(`Delete "${j.title}"? This will remove its PDF and TOC entries.`)) return;
    try {
      await apiRequest(`/admin/journals/${j.id}`, { method: 'DELETE' });
      notify('Journal deleted.', 'success');
      loadTab('journals');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  // ── Category Save ──────────────────────────────────────────────────
  const saveCategory = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: catForm.name,
        description: catForm.description,
        color: catForm.color,
        sort_order: Number(catForm.sort_order || 0),
      };
      if (catForm.id) {
        await apiRequest(`/admin/categories/${catForm.id}`, { method: 'PUT', body: payload });
        notify('Category updated.', 'success');
      } else {
        await apiRequest('/admin/categories', { method: 'POST', body: payload });
        notify('Category created.', 'success');
      }
      setCatModal(false);
      loadTab('categories');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const deleteCategory = async (c) => {
    if (!window.confirm(`Delete category "${c.name}"?`)) return;
    try {
      await apiRequest(`/admin/categories/${c.id}`, { method: 'DELETE' });
      notify('Category deleted.', 'success');
      loadTab('categories');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  // ── Plan Save ──────────────────────────────────────────────────────
  const savePlan = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: planForm.name,
        description: planForm.description,
        duration_days: Number(planForm.duration_days),
        price_inr: Number(planForm.price_inr),
        is_active: Boolean(planForm.is_active),
        features: planForm.featuresText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
      };
      if (planForm.id) {
        await apiRequest(`/admin/plans/${planForm.id}`, { method: 'PUT', body: payload });
        notify('Plan updated.', 'success');
      } else {
        await apiRequest('/admin/plans', { method: 'POST', body: payload });
        notify('Plan created.', 'success');
      }
      setPlanModal(false);
      loadTab('subscriptions');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  // ── CSV Download with Auth Header ──────────────────────────────────
  const exportPaymentsCsv = async () => {
    try {
      const res = await fetch(resolveApiPath('/api/admin/payments/export.csv'), {
        headers: { Authorization: `Bearer ${getStoredToken()}` },
        credentials: 'include',
      });
      if (!res.ok) throw new Error('Export failed.');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'maa-akshara-payments.csv';
      a.click();
      URL.revokeObjectURL(url);
      notify('Payments CSV downloaded.', 'success');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6">
      {/* Top Bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-navy px-6 py-5 text-white">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gold text-navy">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold">
              Maa Akshara Control Center
            </p>
            <h1 className="font-serif text-2xl font-bold">Admin Panel</h1>
          </div>
        </div>
        <Link to="/journals" className="btn-outline-gold text-xs py-2">
          <ExternalLink className="h-3.5 w-3.5" />
          View Live Storefront
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Sidebar */}
        <aside className="lg:col-span-3 xl:col-span-2">
          <div className="card-editorial p-2 flex lg:flex-col gap-1 overflow-x-auto">
            {SIDEBAR_TABS.map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={`flex shrink-0 items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                    active
                      ? 'bg-navy text-gold shadow-sm dark:bg-gold dark:text-navy'
                      : 'text-slate-600 hover:bg-paper dark:text-slate-300 dark:hover:bg-[#1a2748]'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="whitespace-nowrap">{t.label}</span>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Main Panel */}
        <div className="lg:col-span-9 xl:col-span-10 min-w-0">
          {loading ? (
            <div className="card-editorial flex min-h-[380px] items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-gold" />
            </div>
          ) : (
            <>
              {/* ── 1. Analytics ─────────────────────────────────────── */}
              {tab === 'analytics' && analytics && (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
                    {[
                      { label: 'Total Revenue', value: formatInr(analytics.kpis.total_revenue_inr), sub: `${analytics.kpis.total_paid_orders} paid orders` },
                      { label: 'Published Journals', value: analytics.kpis.published_journals, sub: `${analytics.kpis.total_journals} total issues` },
                      { label: 'Registered Users', value: analytics.kpis.total_users, sub: `${analytics.kpis.active_subscriptions} active passes` },
                      { label: 'Total Views', value: analytics.kpis.total_views, sub: `${analytics.kpis.unread_messages} new enquiries` },
                    ].map((k) => (
                      <div key={k.label} className="card-editorial p-5">
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                          {k.label}
                        </p>
                        <p className="mt-2 font-serif text-3xl font-bold text-navy dark:text-white">
                          {k.value}
                        </p>
                        <p className="mt-1 text-xs text-emerald-600 dark:text-emerald-400">
                          {k.sub}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="grid gap-6 xl:grid-cols-12">
                    <div className="card-editorial p-5 xl:col-span-7">
                      <h2 className="font-serif text-lg font-bold text-navy dark:text-white mb-4">
                        Monthly Revenue (INR)
                      </h2>
                      <div className="h-64 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={analytics.revenue_series}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                            <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                            <YAxis tick={{ fontSize: 12 }} />
                            <Tooltip
                              formatter={(val) => [formatInr(val), 'Revenue']}
                              contentStyle={{ borderRadius: 10, borderColor: '#c9a24b' }}
                            />
                            <Bar dataKey="revenue" fill="#0b1b3a" radius={[6, 6, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    <div className="card-editorial p-5 xl:col-span-5">
                      <h2 className="font-serif text-lg font-bold text-navy dark:text-white mb-4">
                        Top Journals
                      </h2>
                      <div className="space-y-3">
                        {analytics.top_journals.map((tj) => (
                          <div
                            key={tj.id}
                            className="flex items-center justify-between gap-3 border-b border-slate-100 pb-2.5 last:border-0 dark:border-[#24325a]"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-navy dark:text-white">
                                {tj.title}
                              </p>
                              <p className="text-[11px] text-slate-500">
                                {tj.views} views • {tj.sales} sales
                              </p>
                            </div>
                            <span className="shrink-0 font-bold text-emerald-600 dark:text-emerald-400 text-sm">
                              {formatInr(tj.revenue)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="card-editorial overflow-hidden">
                    <div className="border-b border-slate-200 px-5 py-3.5 dark:border-[#24325a]">
                      <h2 className="font-serif text-lg font-bold text-navy dark:text-white">
                        Recent Transactions
                      </h2>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead className="bg-paper text-xs uppercase text-slate-500 dark:bg-[#0d162c]">
                          <tr>
                            <th className="px-4 py-2.5">Customer</th>
                            <th className="px-4 py-2.5">Item</th>
                            <th className="px-4 py-2.5">Amount</th>
                            <th className="px-4 py-2.5">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-[#24325a]">
                          {analytics.recent_payments.map((p) => (
                            <tr key={p.id}>
                              <td className="px-4 py-3">
                                <p className="font-medium text-navy dark:text-white">{p.user_name}</p>
                                <p className="text-[11px] text-slate-400">{p.user_email}</p>
                              </td>
                              <td className="px-4 py-3 text-xs">{p.item_title}</td>
                              <td className="px-4 py-3 font-semibold">{formatPaise(p.amount_paise)}</td>
                              <td className="px-4 py-3">
                                <span
                                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                                    p.status === 'paid'
                                      ? 'bg-emerald-100 text-emerald-700'
                                      : p.status === 'failed'
                                      ? 'bg-rose-100 text-rose-700'
                                      : 'bg-amber-100 text-amber-700'
                                  }`}
                                >
                                  {p.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* ── 2. Journals Manager ──────────────────────────────── */}
              {tab === 'journals' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="font-serif text-2xl font-bold text-navy dark:text-white">
                      Manage Journals &amp; PDFs ({journals.length})
                    </h2>
                    <button onClick={openNewJournal} className="btn-gold">
                      <Plus className="h-4 w-4" />
                      Upload New Journal
                    </button>
                  </div>

                  <div className="card-editorial overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead className="border-b border-slate-200 bg-paper text-xs uppercase text-slate-500 dark:border-[#24325a] dark:bg-[#0d162c]">
                          <tr>
                            <th className="px-4 py-3">Journal</th>
                            <th className="px-4 py-3">Category</th>
                            <th className="px-4 py-3">Pricing</th>
                            <th className="px-4 py-3">Files</th>
                            <th className="px-4 py-3">Status</th>
                            <th className="px-4 py-3 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-[#24325a]">
                          {journals.map((j) => (
                            <tr key={j.id} className="hover:bg-paper/60 dark:hover:bg-[#172342]">
                              <td className="px-4 py-3">
                                <div className="flex items-center gap-3">
                                  <img
                                    src={j.cover_url || '/assets/covers/libra-tech-world.svg'}
                                    alt={j.title}
                                    className="h-14 w-10 rounded object-cover border bg-navy"
                                  />
                                  <div className="min-w-0">
                                    <p className="font-semibold text-navy dark:text-white truncate max-w-[220px]">
                                      {j.title}
                                    </p>
                                    <p className="text-[11px] text-slate-400">
                                      {j.volume} {j.issue} ({j.publication_year}) • {j.sales_count || 0} sales
                                    </p>
                                  </div>
                                </div>
                              </td>
                              <td className="px-4 py-3 text-xs">
                                {j.category?.name || '—'}
                              </td>
                              <td className="px-4 py-3">
                                <span className="font-bold text-navy dark:text-gold">
                                  {formatInr(j.price_inr)}
                                </span>
                                {Number(j.mrp_inr) > Number(j.price_inr) && (
                                  <span className="ml-1.5 text-xs text-slate-400 line-through">
                                    {formatInr(j.mrp_inr)}
                                  </span>
                                )}
                              </td>
                              <td className="px-4 py-3 text-[11px] space-y-0.5">
                                <div className={j.has_pdf ? 'text-emerald-600' : 'text-rose-500'}>
                                  {j.has_pdf ? '● Full PDF ready' : '○ Missing PDF'}
                                </div>
                                <div className={j.has_preview_pdf || j.preview_image_url ? 'text-royal dark:text-gold' : 'text-slate-400'}>
                                  {j.has_preview_pdf || j.preview_image_url ? '● Index preview' : '○ No preview'}
                                </div>
                                <div className="text-slate-400">
                                  {j.toc?.length || 0} TOC items
                                </div>
                              </td>
                              <td className="px-4 py-3">
                                <span
                                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                    j.is_published
                                      ? 'bg-emerald-100 text-emerald-700'
                                      : 'bg-slate-200 text-slate-600'
                                  }`}
                                >
                                  {j.is_published ? 'Published' : 'Draft'}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-right whitespace-nowrap space-x-1">
                                <Link
                                  to={`/journals/${j.slug}`}
                                  className="inline-flex rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:border-gold hover:text-navy dark:border-[#24325a] dark:text-slate-300"
                                  title="Preview page"
                                >
                                  <Eye className="h-4 w-4" />
                                </Link>
                                <button
                                  onClick={() => openEditJournal(j)}
                                  className="inline-flex rounded-lg border border-slate-200 p-1.5 text-royal hover:border-gold dark:border-[#24325a] dark:text-gold"
                                  title="Edit journal"
                                >
                                  <Edit3 className="h-4 w-4" />
                                </button>
                                <button
                                  onClick={() => deleteJournal(j)}
                                  className="inline-flex rounded-lg border border-slate-200 p-1.5 text-rose-600 hover:border-rose-400 dark:border-[#24325a]"
                                  title="Delete journal"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* ── 3. Categories Manager ────────────────────────────── */}
              {tab === 'categories' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-serif text-2xl font-bold text-navy dark:text-white">
                      Categories ({categories.length})
                    </h2>
                    <button
                      onClick={() => {
                        setCatForm({ id: '', name: '', description: '', color: '#1d4ed8', sort_order: categories.length + 1 });
                        setCatModal(true);
                      }}
                      className="btn-gold"
                    >
                      <Plus className="h-4 w-4" />
                      Add Category
                    </button>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {categories.map((c) => (
                      <div key={c.id} className="card-editorial p-5 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center gap-3">
                            <span
                              className="h-4 w-4 rounded-full shrink-0"
                              style={{ backgroundColor: c.color }}
                            />
                            <h3 className="font-serif text-lg font-bold text-navy dark:text-white">
                              {c.name}
                            </h3>
                          </div>
                          <p className="mt-2 text-xs text-slate-500">{c.description}</p>
                        </div>
                        <div className="mt-4 flex items-center justify-between border-t pt-3 text-xs dark:border-[#24325a]">
                          <span className="font-semibold text-gold-dark dark:text-gold">
                            {c.journal_count || 0} journals
                          </span>
                          <div className="space-x-2">
                            <button
                              onClick={() => {
                                setCatForm({
                                  id: c.id,
                                  name: c.name,
                                  description: c.description || '',
                                  color: c.color || '#1d4ed8',
                                  sort_order: c.sort_order || 0,
                                });
                                setCatModal(true);
                              }}
                              className="font-semibold text-royal hover:text-gold dark:text-gold"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => deleteCategory(c)}
                              className="font-semibold text-rose-600 hover:text-rose-700"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ── 4. Users Manager ─────────────────────────────────── */}
              {tab === 'users' && (
                <div className="card-editorial overflow-hidden">
                  <div className="border-b border-slate-200 px-5 py-4 dark:border-[#24325a]">
                    <h2 className="font-serif text-xl font-bold text-navy dark:text-white">
                      Users &amp; Access Management ({users.length})
                    </h2>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-paper text-xs uppercase text-slate-500 dark:bg-[#0d162c]">
                        <tr>
                          <th className="px-4 py-3">User</th>
                          <th className="px-4 py-3">Role</th>
                          <th className="px-4 py-3">Owned / Spend</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-[#24325a]">
                        {users.map((u) => (
                          <tr key={u.id}>
                            <td className="px-4 py-3">
                              <p className="font-semibold text-navy dark:text-white">{u.full_name}</p>
                              <p className="text-xs text-slate-400">{u.email}</p>
                            </td>
                            <td className="px-4 py-3">
                              <select
                                value={u.role}
                                onChange={async (e) => {
                                  try {
                                    await apiRequest(`/admin/users/${u.id}`, {
                                      method: 'PATCH',
                                      body: { role: e.target.value },
                                    });
                                    notify('Role updated.', 'success');
                                    loadTab('users');
                                  } catch (err) {
                                    notify(err.message, 'error');
                                  }
                                }}
                                className="input-field py-1 text-xs w-auto"
                              >
                                <option value="user">User</option>
                                <option value="admin">Admin</option>
                              </select>
                            </td>
                            <td className="px-4 py-3 text-xs">
                              <div>{u.owned_journal_ids?.length || 0} journals</div>
                              <div className="text-emerald-600 font-semibold">
                                {formatInr(u.total_spent_inr)}
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                  u.is_active
                                    ? 'bg-emerald-100 text-emerald-700'
                                    : 'bg-rose-100 text-rose-700'
                                }`}
                              >
                                {u.is_active ? 'Active' : 'Suspended'}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                              <button
                                onClick={() => setAccessUser(u)}
                                className="text-xs font-semibold text-royal hover:text-gold dark:text-gold"
                              >
                                Manage Access
                              </button>
                              <button
                                onClick={async () => {
                                  try {
                                    await apiRequest(`/admin/users/${u.id}`, {
                                      method: 'PATCH',
                                      body: { is_active: !u.is_active },
                                    });
                                    notify('Account status updated.', 'success');
                                    loadTab('users');
                                  } catch (err) {
                                    notify(err.message, 'error');
                                  }
                                }}
                                className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600"
                              >
                                {u.is_active ? <Ban className="h-3.5 w-3.5" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                                {u.is_active ? 'Suspend' : 'Activate'}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* ── 5. Payments Manager ──────────────────────────────── */}
              {tab === 'payments' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="font-serif text-2xl font-bold text-navy dark:text-white">
                      Razorpay Payments ({payments.length})
                    </h2>
                    <button onClick={exportPaymentsCsv} className="btn-outline">
                      <Download className="h-4 w-4" />
                      Export CSV
                    </button>
                  </div>

                  <div className="card-editorial overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead className="bg-paper text-xs uppercase text-slate-500 dark:bg-[#0d162c]">
                          <tr>
                            <th className="px-4 py-3">Date</th>
                            <th className="px-4 py-3">Customer</th>
                            <th className="px-4 py-3">Item</th>
                            <th className="px-4 py-3">Order / Payment ID</th>
                            <th className="px-4 py-3">Amount</th>
                            <th className="px-4 py-3">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-[#24325a]">
                          {payments.map((p) => (
                            <tr key={p.id}>
                              <td className="px-4 py-3 text-xs whitespace-nowrap">
                                {formatDateTime(p.created_at)}
                              </td>
                              <td className="px-4 py-3">
                                <p className="font-medium text-navy dark:text-white">{p.user_name}</p>
                                <p className="text-[11px] text-slate-400">{p.user_email}</p>
                              </td>
                              <td className="px-4 py-3 text-xs">
                                <p className="font-medium">{p.item_title}</p>
                                <span className="capitalize text-slate-400">{p.payment_type}</span>
                              </td>
                              <td className="px-4 py-3 font-mono text-[11px]">
                                <div>{p.razorpay_order_id}</div>
                                <div className="text-emerald-600">{p.razorpay_payment_id || '—'}</div>
                              </td>
                              <td className="px-4 py-3 font-bold">{formatPaise(p.amount_paise)}</td>
                              <td className="px-4 py-3">
                                <span
                                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                                    p.status === 'paid'
                                      ? 'bg-emerald-100 text-emerald-700'
                                      : p.status === 'failed'
                                      ? 'bg-rose-100 text-rose-700'
                                      : 'bg-amber-100 text-amber-700'
                                  }`}
                                >
                                  {p.status} {p.is_verified ? '✓' : ''}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* ── 6. Subscriptions & Plans ─────────────────────────── */}
              {tab === 'subscriptions' && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <h2 className="font-serif text-2xl font-bold text-navy dark:text-white">
                      Subscription Plans
                    </h2>
                    <button
                      onClick={() => {
                        setPlanForm({
                          id: '',
                          name: '',
                          description: '',
                          duration_days: 90,
                          price_inr: 299,
                          is_active: true,
                          featuresText: '',
                        });
                        setPlanModal(true);
                      }}
                      className="btn-gold"
                    >
                      <Plus className="h-4 w-4" />
                      New Plan
                    </button>
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    {subsData.plans.map((pl) => (
                      <div key={pl.id} className="card-editorial p-5">
                        <div className="flex items-start justify-between">
                          <div>
                            <h3 className="font-serif text-xl font-bold text-navy dark:text-white">
                              {pl.name}
                            </h3>
                            <p className="text-xs text-slate-500 mt-1">{pl.description}</p>
                          </div>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              pl.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'
                            }`}
                          >
                            {pl.is_active ? 'Active' : 'Hidden'}
                          </span>
                        </div>
                        <div className="mt-4 flex items-center justify-between border-t pt-3 dark:border-[#24325a]">
                          <span className="font-serif text-2xl font-bold text-navy dark:text-gold">
                            {formatInr(pl.price_inr)}{' '}
                            <span className="font-sans text-xs font-normal text-slate-500">
                              / {pl.duration_days}d
                            </span>
                          </span>
                          <button
                            onClick={() => {
                              setPlanForm({
                                id: pl.id,
                                name: pl.name,
                                description: pl.description || '',
                                duration_days: pl.duration_days,
                                price_inr: pl.price_inr,
                                is_active: pl.is_active,
                                featuresText: (pl.features || []).join('\n'),
                              });
                              setPlanModal(true);
                            }}
                            className="text-xs font-semibold text-royal hover:text-gold dark:text-gold"
                          >
                            Edit Plan
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="card-editorial overflow-hidden">
                    <div className="border-b border-slate-200 px-5 py-3.5 dark:border-[#24325a]">
                      <h3 className="font-serif text-lg font-bold text-navy dark:text-white">
                        Subscriber Ledger ({subsData.subscriptions.length})
                      </h3>
                    </div>
                    {subsData.subscriptions.length === 0 ? (
                      <p className="p-8 text-center text-sm text-slate-500">
                        No active subscriptions yet.
                      </p>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                          <thead className="bg-paper text-xs uppercase text-slate-500 dark:bg-[#0d162c]">
                            <tr>
                              <th className="px-4 py-2.5">User</th>
                              <th className="px-4 py-2.5">Plan</th>
                              <th className="px-4 py-2.5">Ends</th>
                              <th className="px-4 py-2.5">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-[#24325a]">
                            {subsData.subscriptions.map((s) => (
                              <tr key={s.id}>
                                <td className="px-4 py-3">
                                  <p className="font-medium">{s.user_name}</p>
                                  <p className="text-xs text-slate-400">{s.user_email}</p>
                                </td>
                                <td className="px-4 py-3 text-xs">{s.plan_name}</td>
                                <td className="px-4 py-3 text-xs">{formatDate(s.ends_at)}</td>
                                <td className="px-4 py-3">
                                  <select
                                    value={s.status}
                                    onChange={async (e) => {
                                      try {
                                        await apiRequest(`/admin/subscriptions/${s.id}`, {
                                          method: 'PATCH',
                                          body: { status: e.target.value },
                                        });
                                        notify('Subscription updated.', 'success');
                                        loadTab('subscriptions');
                                      } catch (err) {
                                        notify(err.message, 'error');
                                      }
                                    }}
                                    className="input-field py-1 text-xs w-auto"
                                  >
                                    <option value="active">Active</option>
                                    <option value="expired">Expired</option>
                                    <option value="cancelled">Cancelled</option>
                                  </select>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ── 7. Contact Enquiries ─────────────────────────────── */}
              {tab === 'messages' && (
                <div className="space-y-4">
                  <h2 className="font-serif text-2xl font-bold text-navy dark:text-white">
                    Contact Enquiries ({messages.length})
                  </h2>
                  {messages.length === 0 ? (
                    <div className="card-editorial p-10 text-center text-sm text-slate-500">
                      No messages yet.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {messages.map((m) => (
                        <div key={m.id} className="card-editorial p-5 space-y-2">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <h3 className="font-serif text-lg font-bold text-navy dark:text-white">
                                {m.subject}
                              </h3>
                              <p className="text-xs text-slate-500">
                                {m.name} ({m.email}) • {formatDateTime(m.created_at)}
                              </p>
                            </div>
                            <select
                              value={m.status}
                              onChange={async (e) => {
                                try {
                                  await apiRequest(`/admin/messages/${m.id}`, {
                                    method: 'PATCH',
                                    body: { status: e.target.value },
                                  });
                                  notify('Status updated.', 'success');
                                  loadTab('messages');
                                } catch (err) {
                                  notify(err.message, 'error');
                                }
                              }}
                              className="input-field py-1 text-xs w-auto"
                            >
                              <option value="new">New</option>
                              <option value="replied">Replied</option>
                              <option value="closed">Closed</option>
                            </select>
                          </div>
                          <p className="text-sm text-slate-600 dark:text-slate-300 whitespace-pre-line">
                            {m.message}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* ── Journal Create/Edit Modal ──────────────────────────────── */}
      {journalModal && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm">
          <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-[#121d38]">
            <div className="flex items-center justify-between bg-navy px-6 py-4 text-white">
              <h3 className="font-serif text-xl font-bold">
                {jForm.id ? 'Edit Journal' : 'Upload New Journal'}
              </h3>
              <button onClick={() => setJournalModal(false)} className="text-slate-300 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={saveJournal} className="flex-1 overflow-y-auto p-6 space-y-5 text-sm">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                    Journal Title *
                  </label>
                  <input
                    required
                    value={jForm.title}
                    onChange={(e) => setJForm({ ...jForm, title: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                    Subtitle
                  </label>
                  <input
                    value={jForm.subtitle}
                    onChange={(e) => setJForm({ ...jForm, subtitle: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                    Category
                  </label>
                  <select
                    value={jForm.category_id}
                    onChange={(e) => setJForm({ ...jForm, category_id: e.target.value })}
                    className="input-field"
                  >
                    <option value="">Select category</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                    ISSN
                  </label>
                  <input
                    value={jForm.issn}
                    onChange={(e) => setJForm({ ...jForm, issn: e.target.value })}
                    placeholder="e.g. 3107-7072 (Print)"
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                    Volume / Issue
                  </label>
                  <div className="flex gap-2">
                    <input
                      value={jForm.volume}
                      onChange={(e) => setJForm({ ...jForm, volume: e.target.value })}
                      placeholder="Vol. 2"
                      className="input-field"
                    />
                    <input
                      value={jForm.issue}
                      onChange={(e) => setJForm({ ...jForm, issue: e.target.value })}
                      placeholder="Issue 1"
                      className="input-field"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                      Year
                    </label>
                    <input
                      type="number"
                      value={jForm.publication_year}
                      onChange={(e) => setJForm({ ...jForm, publication_year: e.target.value })}
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                      Pages
                    </label>
                    <input
                      type="number"
                      value={jForm.page_count}
                      onChange={(e) => setJForm({ ...jForm, page_count: e.target.value })}
                      className="input-field"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                    Selling Price (₹) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={jForm.price_inr}
                    onChange={(e) => setJForm({ ...jForm, price_inr: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                    MRP (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={jForm.mrp_inr}
                    onChange={(e) => setJForm({ ...jForm, mrp_inr: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                    Description
                  </label>
                  <textarea
                    rows={3}
                    value={jForm.description}
                    onChange={(e) => setJForm({ ...jForm, description: e.target.value })}
                    className="input-field"
                  />
                </div>
              </div>

              {/* File Uploads */}
              <div className="rounded-xl border-2 border-gold/45 bg-paper p-4 dark:bg-[#0d162c] space-y-3">
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-navy dark:text-gold">
                  <Upload className="h-4 w-4" />
                  Upload Journal PDF &amp; Assets
                </p>
                <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                  When you upload the full journal PDF, we automatically store it privately, detect
                  total pages, and extract <strong>only the chosen Index/Preview page</strong> so
                  unpaid visitors can never access the rest of the journal.
                </p>
                <div className="grid gap-3 sm:grid-cols-2 text-xs">
                  <label className="block">
                    <span className="font-semibold text-navy dark:text-white">
                      Full Journal PDF (Private, max 50 MB) {!jForm.id ? '*' : ''}
                    </span>
                    <input
                      type="file"
                      accept="application/pdf"
                      required={!jForm.id}
                      onChange={(e) => setJFiles({ ...jFiles, full_pdf: e.target.files?.[0] || null })}
                      className="mt-1 block w-full text-xs"
                    />
                  </label>
                  <label className="block">
                    <span className="font-semibold text-navy dark:text-white">
                      Free Index / Preview Page #
                    </span>
                    <input
                      type="number"
                      min="1"
                      value={jForm.preview_page}
                      onChange={(e) => setJForm({ ...jForm, preview_page: e.target.value })}
                      placeholder="1 (or 2 if page 1 is cover)"
                      className="input-field mt-1 py-1.5 text-xs"
                    />
                  </label>
                  <label className="block">
                    <span className="font-semibold text-navy dark:text-white">
                      Cover Image (PNG/JPG/WebP)
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => setJFiles({ ...jFiles, cover_image: e.target.files?.[0] || null })}
                      className="mt-1 block w-full text-xs"
                    />
                  </label>
                  <label className="block">
                    <span className="font-semibold text-navy dark:text-white">
                      Free Index Preview Image
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => setJFiles({ ...jFiles, preview_image: e.target.files?.[0] || null })}
                      className="mt-1 block w-full text-xs"
                    />
                  </label>
                  <label className="block">
                    <span className="font-semibold text-navy dark:text-white">
                      Optional Preview PDF
                    </span>
                    <input
                      type="file"
                      accept="application/pdf"
                      onChange={(e) => setJFiles({ ...jFiles, preview_pdf: e.target.files?.[0] || null })}
                      className="mt-1 block w-full text-xs"
                    />
                  </label>
                </div>
              </div>

              {/* Table of Contents Editor */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Index / Table of Contents (Shown Free)
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      setJForm({
                        ...jForm,
                        toc: [
                          ...jForm.toc,
                          {
                            serial_no: jForm.toc.length + 1,
                            title: '',
                            authors: '',
                            page_range: '',
                            start_page: jForm.toc.length + 3,
                          },
                        ],
                      })
                    }
                    className="text-xs font-semibold text-royal hover:text-gold dark:text-gold"
                  >
                    + Add Paper Row
                  </button>
                </div>

                {jForm.toc.map((row, idx) => (
                  <div
                    key={idx}
                    className="grid gap-2 rounded-xl border border-slate-200 p-3 sm:grid-cols-12 dark:border-[#24325a]"
                  >
                    <input
                      placeholder="Paper title"
                      value={row.title}
                      onChange={(e) => {
                        const next = [...jForm.toc];
                        next[idx] = { ...row, title: e.target.value };
                        setJForm({ ...jForm, toc: next });
                      }}
                      className="input-field py-1.5 text-xs sm:col-span-5"
                    />
                    <input
                      placeholder="Authors"
                      value={row.authors}
                      onChange={(e) => {
                        const next = [...jForm.toc];
                        next[idx] = { ...row, authors: e.target.value };
                        setJForm({ ...jForm, toc: next });
                      }}
                      className="input-field py-1.5 text-xs sm:col-span-3"
                    />
                    <input
                      placeholder="05–09"
                      value={row.page_range}
                      onChange={(e) => {
                        const next = [...jForm.toc];
                        next[idx] = { ...row, page_range: e.target.value };
                        setJForm({ ...jForm, toc: next });
                      }}
                      className="input-field py-1.5 text-xs sm:col-span-2"
                    />
                    <div className="flex items-center gap-1 sm:col-span-2">
                      <input
                        type="number"
                        min="1"
                        title="PDF jump page"
                        value={row.start_page}
                        onChange={(e) => {
                          const next = [...jForm.toc];
                          next[idx] = { ...row, start_page: Number(e.target.value) };
                          setJForm({ ...jForm, toc: next });
                        }}
                        className="input-field py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setJForm({ ...jForm, toc: jForm.toc.filter((_, i) => i !== idx) })
                        }
                        className="text-rose-500 p-1"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Flags */}
              <div className="flex flex-wrap gap-6 pt-1">
                <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={jForm.is_published}
                    onChange={(e) => setJForm({ ...jForm, is_published: e.target.checked })}
                    className="h-4 w-4 accent-gold"
                  />
                  Published (visible in library)
                </label>
                <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={jForm.is_featured}
                    onChange={(e) => setJForm({ ...jForm, is_featured: e.target.checked })}
                    className="h-4 w-4 accent-gold"
                  />
                  Featured on Home page
                </label>
              </div>

              <div className="flex justify-end gap-3 border-t pt-4 dark:border-[#24325a]">
                <button type="button" onClick={() => setJournalModal(false)} className="btn-outline">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="btn-gold">
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  {jForm.id ? 'Save Changes' : 'Create & Publish'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Category Modal ─────────────────────────────────────────── */}
      {catModal && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <form onSubmit={saveCategory} className="card-editorial w-full max-w-md p-6 space-y-4">
            <h3 className="font-serif text-xl font-bold text-navy dark:text-white">
              {catForm.id ? 'Edit Category' : 'New Category'}
            </h3>
            <input
              required
              placeholder="Category name"
              value={catForm.name}
              onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
              className="input-field"
            />
            <textarea
              rows={3}
              placeholder="Description"
              value={catForm.description}
              onChange={(e) => setCatForm({ ...catForm, description: e.target.value })}
              className="input-field"
            />
            <div className="flex items-center gap-3">
              <label className="text-xs font-semibold text-slate-500">Badge Color</label>
              <input
                type="color"
                value={catForm.color}
                onChange={(e) => setCatForm({ ...catForm, color: e.target.value })}
                className="h-9 w-12 rounded border cursor-pointer"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setCatModal(false)} className="btn-outline">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="btn-gold">
                Save
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ── Plan Modal ─────────────────────────────────────────────── */}
      {planModal && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <form onSubmit={savePlan} className="card-editorial w-full max-w-md p-6 space-y-4">
            <h3 className="font-serif text-xl font-bold text-navy dark:text-white">
              {planForm.id ? 'Edit Subscription Plan' : 'New Subscription Plan'}
            </h3>
            <input
              required
              placeholder="Plan name"
              value={planForm.name}
              onChange={(e) => setPlanForm({ ...planForm, name: e.target.value })}
              className="input-field"
            />
            <textarea
              rows={2}
              placeholder="Short description"
              value={planForm.description}
              onChange={(e) => setPlanForm({ ...planForm, description: e.target.value })}
              className="input-field"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                required
                min="1"
                placeholder="Price INR"
                value={planForm.price_inr}
                onChange={(e) => setPlanForm({ ...planForm, price_inr: e.target.value })}
                className="input-field"
              />
              <input
                type="number"
                required
                min="1"
                placeholder="Duration days"
                value={planForm.duration_days}
                onChange={(e) => setPlanForm({ ...planForm, duration_days: e.target.value })}
                className="input-field"
              />
            </div>
            <textarea
              rows={3}
              placeholder="Features (one per line)"
              value={planForm.featuresText}
              onChange={(e) => setPlanForm({ ...planForm, featuresText: e.target.value })}
              className="input-field text-xs"
            />
            <label className="inline-flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={planForm.is_active}
                onChange={(e) => setPlanForm({ ...planForm, is_active: e.target.checked })}
              />
              Active on storefront
            </label>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setPlanModal(false)} className="btn-outline">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="btn-gold">
                Save Plan
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ── Manual Access Modal ────────────────────────────────────── */}
      {accessUser && (
        <div
          onClick={() => setAccessUser(null)}
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="card-editorial w-full max-w-lg p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-serif text-xl font-bold text-navy dark:text-white">
                  Journal Access: {accessUser.full_name}
                </h3>
                <p className="text-xs text-slate-400">{accessUser.email}</p>
              </div>
              <button onClick={() => setAccessUser(null)}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="max-h-72 overflow-y-auto divide-y dark:divide-[#24325a]">
              {journals.map((j) => {
                const owned = accessUser.owned_journal_ids?.includes(j.id);
                return (
                  <div key={j.id} className="flex items-center justify-between py-2.5 text-sm">
                    <span className="truncate pr-3 font-medium">{j.title}</span>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await apiRequest(`/admin/users/${accessUser.id}/access`, {
                            method: 'POST',
                            body: { journal_id: j.id, action: owned ? 'revoke' : 'grant' },
                          });
                          notify(owned ? 'Access revoked.' : 'Access granted.', 'success');
                          const updatedUsers = await apiRequest('/admin/users');
                          setUsers(updatedUsers.users || []);
                          setAccessUser(updatedUsers.users.find((x) => x.id === accessUser.id) || null);
                        } catch (err) {
                          notify(err.message, 'error');
                        }
                      }}
                      className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                        owned
                          ? 'bg-rose-100 text-rose-700 hover:bg-rose-200'
                          : 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'
                      }`}
                    >
                      {owned ? 'Revoke' : 'Grant Free'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
