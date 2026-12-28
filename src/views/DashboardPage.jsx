'use client';

import { useEffect, useState, useCallback } from 'react';
import { Link, useSearchParams } from '@/lib/nextRouterCompat';
import {
  BookOpen,
  CreditCard,
  Crown,
  User,
  Loader2,
  CheckCircle2,
  ShieldCheck,
  Clock,
  Receipt,
  Lock,
  Sparkles,
} from 'lucide-react';
import { apiRequest } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../components/Toast.jsx';
import { useCheckout } from '../components/CheckoutModal.jsx';
import { formatInr, formatPaise, formatDate, formatDateTime } from '../lib/format.js';

const TABS = [
  { id: 'library', label: 'My Library', icon: BookOpen },
  { id: 'subscriptions', label: 'Subscriptions', icon: Crown },
  { id: 'payments', label: 'Payment History', icon: CreditCard },
  { id: 'profile', label: 'Profile & Security', icon: User },
];

export function DashboardPage() {
  const { user, refreshMe } = useAuth();
  const { notify } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'library';

  const [data, setData] = useState(null);
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [receipt, setReceipt] = useState(null);

  const [profileForm, setProfileForm] = useState({
    full_name: user?.full_name || '',
    phone: user?.phone || '',
    institution: user?.institution || '',
  });
  const [pwForm, setPwForm] = useState({ current_password: '', new_password: '' });
  const [saving, setSaving] = useState(false);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const [ov, pl] = await Promise.all([
        apiRequest('/dashboard/overview'),
        apiRequest('/plans'),
      ]);
      setData(ov);
      setPlans(pl.plans || []);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    if (user) {
      setProfileForm({
        full_name: user.full_name || '',
        phone: user.phone || '',
        institution: user.institution || '',
      });
    }
  }, [user]);

  const checkout = useCheckout({
    onSuccess: async () => {
      notify('Subscription activated! Every journal is now unlocked.', 'success');
      await refreshMe();
      await loadOverview();
    },
    onError: (err) => notify(err.message, 'error'),
  });

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiRequest('/auth/profile', { method: 'PATCH', body: profileForm });
      await refreshMe();
      notify('Profile updated successfully.', 'success');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await apiRequest('/auth/change-password', { method: 'POST', body: pwForm });
      notify(res.message || 'Password updated.', 'success');
      setPwForm({ current_password: '', new_password: '' });
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const setTab = (id) => {
    const next = new URLSearchParams(searchParams);
    next.set('tab', id);
    setSearchParams(next);
  };

  if (loading && !data) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-gold" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {checkout.modal}

      {/* Header */}
      <div className="mb-8 rounded-2xl bg-navy p-6 text-white sm:p-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
            Reader Dashboard
          </p>
          <h1 className="mt-1 font-serif text-3xl font-bold">Welcome, {user?.full_name}</h1>
          <p className="mt-1 text-sm text-slate-300">
            {user?.email} {user?.institution ? `• ${user.institution}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          {user?.role === 'admin' && (
            <Link to="/admin" className="btn-gold">
              <ShieldCheck className="h-4 w-4" />
              Open Admin Panel
            </Link>
          )}
          <Link to="/journals" className="btn-outline-gold">
            Browse Journals
          </Link>
        </div>
      </div>

      {/* KPI Row */}
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: 'Unlocked Journals', value: data?.stats?.owned_journals ?? 0, icon: BookOpen },
          { label: 'Paid Orders', value: data?.stats?.total_orders ?? 0, icon: CheckCircle2 },
          { label: 'Total Spent', value: formatInr(data?.stats?.total_spent_inr ?? 0), icon: CreditCard },
          { label: 'Active Pass', value: data?.active_subscription ? 'Active' : 'None', icon: Crown },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="card-editorial p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  {stat.label}
                </span>
                <Icon className="h-4 w-4 text-gold" />
              </div>
              <p className="mt-2 font-serif text-2xl font-bold text-navy dark:text-white">
                {stat.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* Tabs */}
      <div className="mb-6 flex flex-wrap gap-2 border-b border-slate-200 pb-3 dark:border-[#24325a]">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
                active
                  ? 'bg-navy text-gold dark:bg-gold dark:text-navy'
                  : 'text-slate-600 hover:bg-white dark:text-slate-300 dark:hover:bg-[#121d38]'
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* ── Library Tab ─────────────────────────────────────────── */}
      {activeTab === 'library' && (
        <div className="space-y-6">
          {data?.active_subscription && (
            <div className="rounded-2xl border border-gold/40 bg-gradient-to-r from-navy to-navy-soft p-5 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Sparkles className="h-7 w-7 text-gold shrink-0" />
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-gold">
                    All-Access Pass Active
                  </p>
                  <p className="font-serif text-lg font-bold">
                    {data.active_subscription.plan?.name} — valid until{' '}
                    {formatDate(data.active_subscription.ends_at)}
                  </p>
                </div>
              </div>
              <Link to="/journals" className="btn-gold shrink-0">
                Read Any Journal
              </Link>
            </div>
          )}

          {data?.purchased_journals?.length > 0 ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {data.purchased_journals.map((j) => (
                <div key={j.id} className="card-editorial flex overflow-hidden">
                  <img
                    src={j.cover_url}
                    alt={j.title}
                    className="w-28 shrink-0 object-cover bg-navy"
                  />
                  <div className="flex flex-1 flex-col p-4">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                      Unlocked via {j.granted_via}
                    </span>
                    <h3 className="mt-1 font-serif text-lg font-bold text-navy dark:text-white line-clamp-1">
                      {j.title}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {j.volume} {j.issue} ({j.publication_year})
                    </p>
                    {j.reading_log && (
                      <p className="mt-2 inline-flex items-center gap-1 text-[11px] text-slate-400">
                        <Clock className="h-3 w-3" />
                        Last read page {j.reading_log.last_page}
                      </p>
                    )}
                    <div className="mt-auto pt-3 flex gap-2">
                      <Link
                        to={`/reader/${j.slug}`}
                        className="btn-gold flex-1 py-2 text-xs"
                      >
                        <BookOpen className="h-3.5 w-3.5" />
                        Read Now
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="card-editorial py-14 text-center px-6">
              <BookOpen className="mx-auto h-12 w-12 text-slate-400 mb-3" />
              <h3 className="font-serif text-xl font-bold text-navy dark:text-white">
                No journals unlocked yet
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Preview any journal’s free Index page and unlock it securely with Razorpay.
              </p>
              <Link to="/journals" className="btn-gold mt-5">
                Explore Journal Library
              </Link>
            </div>
          )}
        </div>
      )}

      {/* ── Subscriptions Tab ───────────────────────────────────── */}
      {activeTab === 'subscriptions' && (
        <div className="space-y-6">
          {data?.active_subscription && (
            <div className="card-editorial p-6 border-emerald-500/40">
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600">
                Current Active Subscription
              </p>
              <h3 className="mt-1 font-serif text-2xl font-bold text-navy dark:text-white">
                {data.active_subscription.plan?.name}
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Started {formatDate(data.active_subscription.starts_at)} • Expires{' '}
                <strong>{formatDate(data.active_subscription.ends_at)}</strong>
              </p>
            </div>
          )}

          <div className="grid gap-6 md:grid-cols-2">
            {plans.map((plan) => (
              <div key={plan.id} className="card-editorial flex flex-col justify-between p-6">
                <div>
                  <h3 className="font-serif text-2xl font-bold text-navy dark:text-white">
                    {plan.name}
                  </h3>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    {plan.description}
                  </p>
                  <div className="mt-4 flex items-baseline gap-2">
                    <span className="font-serif text-4xl font-bold text-navy dark:text-gold">
                      {formatInr(plan.price_inr)}
                    </span>
                    <span className="text-xs text-slate-500">/ {plan.duration_days} days</span>
                  </div>
                  <ul className="mt-5 space-y-2 text-sm text-slate-600 dark:text-slate-300">
                    {(plan.features || []).map((f, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-gold mt-0.5" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <button
                  disabled={checkout.busy}
                  onClick={() =>
                    checkout.startCheckout({ payment_type: 'subscription', plan_id: plan.id })
                  }
                  className="btn-gold mt-6 w-full py-3"
                >
                  {checkout.busy ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CreditCard className="h-4 w-4" />
                  )}
                  Subscribe — {formatInr(plan.price_inr)}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Payment History Tab ─────────────────────────────────── */}
      {activeTab === 'payments' && (
        <div className="card-editorial overflow-hidden">
          <div className="border-b border-slate-200 px-5 py-4 dark:border-[#24325a]">
            <h2 className="font-serif text-xl font-bold text-navy dark:text-white">
              Payment History
            </h2>
          </div>
          {data?.payments?.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-paper text-xs uppercase tracking-wider text-slate-500 dark:border-[#24325a] dark:bg-[#0d162c]">
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Item</th>
                    <th className="px-4 py-3">Order / Payment ID</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Receipt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-[#24325a]">
                  {data.payments.map((p) => (
                    <tr key={p.id} className="hover:bg-paper/60 dark:hover:bg-[#172342]">
                      <td className="px-4 py-3 text-xs whitespace-nowrap">
                        {formatDateTime(p.created_at)}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-navy dark:text-white">
                          {p.journal_title || p.plan_name || p.payment_type}
                        </p>
                        <p className="text-[11px] text-slate-400 capitalize">{p.payment_type}</p>
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                        <div>{p.razorpay_order_id}</div>
                        {p.razorpay_payment_id && (
                          <div className="text-emerald-600 dark:text-emerald-400">
                            {p.razorpay_payment_id}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 font-semibold text-navy dark:text-white">
                        {formatPaise(p.amount_paise)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                            p.status === 'paid'
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                              : p.status === 'failed'
                              ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                              : 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                          }`}
                        >
                          {p.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {p.status === 'paid' && (
                          <button
                            onClick={() => setReceipt(p)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-royal hover:text-gold dark:text-gold"
                          >
                            <Receipt className="h-3.5 w-3.5" />
                            View
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-10 text-center text-sm text-slate-500">
              No payments recorded yet.
            </div>
          )}
        </div>
      )}

      {/* ── Profile & Security Tab ──────────────────────────────── */}
      {activeTab === 'profile' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <form onSubmit={handleProfileSave} className="card-editorial p-6 space-y-4">
            <h2 className="font-serif text-xl font-bold text-navy dark:text-white">
              Account Details
            </h2>
            <div className="gold-rule" />
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                Full Name
              </label>
              <input
                required
                value={profileForm.full_name}
                onChange={(e) => setProfileForm({ ...profileForm, full_name: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                Email (Read-Only)
              </label>
              <input disabled value={user?.email || ''} className="input-field opacity-70" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                Phone
              </label>
              <input
                value={profileForm.phone}
                onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                Institution
              </label>
              <input
                value={profileForm.institution}
                onChange={(e) => setProfileForm({ ...profileForm, institution: e.target.value })}
                className="input-field"
              />
            </div>
            <button type="submit" disabled={saving} className="btn-gold">
              Save Changes
            </button>
          </form>

          <form onSubmit={handlePasswordChange} className="card-editorial p-6 space-y-4">
            <h2 className="flex items-center gap-2 font-serif text-xl font-bold text-navy dark:text-white">
              <Lock className="h-5 w-5 text-gold" />
              Change Password
            </h2>
            <div className="gold-rule" />
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                Current Password
              </label>
              <input
                type="password"
                required
                value={pwForm.current_password}
                onChange={(e) => setPwForm({ ...pwForm, current_password: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                New Password
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={pwForm.new_password}
                onChange={(e) => setPwForm({ ...pwForm, new_password: e.target.value })}
                placeholder="Minimum 8 characters"
                className="input-field"
              />
            </div>
            <button type="submit" disabled={saving} className="btn-navy">
              Update Password
            </button>
          </form>
        </div>
      )}

      {/* Receipt Modal */}
      {receipt && (
        <div
          onClick={() => setReceipt(null)}
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl text-navy space-y-4"
          >
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-gold-dark">
                  Payment Receipt
                </p>
                <h3 className="font-serif text-xl font-bold">Maa Akshara Publications</h3>
              </div>
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                PAID
              </span>
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Customer</span>
                <span className="font-semibold">{user?.full_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Email</span>
                <span>{user?.email}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Item</span>
                <span className="font-semibold">
                  {receipt.journal_title || receipt.plan_name}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Order ID</span>
                <span className="font-mono">{receipt.razorpay_order_id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Payment ID</span>
                <span className="font-mono">{receipt.razorpay_payment_id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Date</span>
                <span>{formatDateTime(receipt.created_at)}</span>
              </div>
              <div className="flex justify-between border-t pt-3 text-base font-bold">
                <span>Total Paid</span>
                <span>{formatPaise(receipt.amount_paise)}</span>
              </div>
            </div>
            <div className="flex gap-2 pt-2">
              <button onClick={() => window.print()} className="btn-navy flex-1">
                Print Receipt
              </button>
              <button onClick={() => setReceipt(null)} className="btn-outline flex-1">
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
