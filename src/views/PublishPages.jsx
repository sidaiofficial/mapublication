'use client';

import { useState } from 'react';
import { Link } from '@/lib/nextRouterCompat';
import { FileText, Package, HelpCircle, Send, CheckCircle2, ArrowRight } from 'lucide-react';
import { apiRequest } from '../lib/api.js';
import { useToast } from '../components/Toast.jsx';

export function PublishPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="mb-10 rounded-2xl bg-navy px-6 py-12 text-white sm:px-10">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
          Author Services
        </p>
        <h1 className="mt-2 font-serif text-3xl font-bold sm:text-5xl">Publish Your Book</h1>
        <p className="mt-3 max-w-2xl text-sm text-slate-300 sm:text-base">
          Maa Akshara Group of Publications brings author and reader together with clear manuscript
          review, editorial preparation, design, and listing support.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {[
          {
            icon: FileText,
            title: 'Submit Manuscript',
            desc: 'Send us your work title, contact details, and synopsis for editorial review.',
            to: '/publish/manuscript',
            cta: 'Submit details',
          },
          {
            icon: Package,
            title: 'Bulk Orders',
            desc: 'Order multiple copies of books or journals for institutions, libraries, and events.',
            to: '/publish/bulk-order',
            cta: 'Request quote',
          },
          {
            icon: HelpCircle,
            title: 'FAQ',
            desc: 'Common questions about journals, protected reading, book orders, and publishing.',
            to: '/faq',
            cta: 'Read FAQ',
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.title}
              to={card.to}
              className="card-editorial group flex flex-col justify-between p-6 hover:-translate-y-1 hover:border-gold hover:shadow-editorial"
            >
              <div>
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-navy text-gold">
                  <Icon className="h-6 w-6" />
                </div>
                <h2 className="font-serif text-2xl font-bold text-navy group-hover:text-royal dark:text-white dark:group-hover:text-gold">
                  {card.title}
                </h2>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{card.desc}</p>
              </div>
              <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-royal group-hover:text-gold dark:text-gold">
                {card.cta} <ArrowRight className="h-4 w-4" />
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

function EnquiryForm({ kind, title, subtitle, workLabel, workPlaceholder }) {
  const { notify } = useToast();
  const [form, setForm] = useState({ name: '', email: '', phone: '', work: '', details: '' });
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await apiRequest('/contact', {
        method: 'POST',
        body: {
          name: form.name,
          email: form.email,
          subject: `[${kind}] ${form.work}`,
          message: `Phone: ${form.phone}\n${workLabel}: ${form.work}\n\n${form.details}`,
        },
      });
      setDone(true);
      setForm({ name: '', email: '', phone: '', work: '', details: '' });
      notify(`${kind} submitted successfully!`, 'success');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <div className="card-editorial p-6 sm:p-8 space-y-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-dark dark:text-gold">
            Maa Akshara Editorial Desk
          </p>
          <h1 className="mt-1 font-serif text-3xl font-bold text-navy dark:text-white">{title}</h1>
          <div className="gold-rule" />
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>
        </div>

        {done && (
          <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900 dark:border-emerald-800/50 dark:bg-emerald-950/30 dark:text-emerald-200">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
            <span>Saved directly to Supabase and routed to the Admin Panel → Enquiries queue.</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">Name</label>
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">Email</label>
              <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input-field" />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">Phone</label>
              <input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">{workLabel}</label>
              <input required placeholder={workPlaceholder} value={form.work} onChange={(e) => setForm({ ...form, work: e.target.value })} className="input-field" />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">Details</label>
            <textarea rows={5} required minLength={10} value={form.details} onChange={(e) => setForm({ ...form, details: e.target.value })} className="input-field" />
          </div>
          <button type="submit" disabled={busy} className="btn-gold px-6 py-3">
            <Send className="h-4 w-4" />
            {busy ? 'Sending...' : 'Send Details'}
          </button>
        </form>
      </div>
    </div>
  );
}

export function ManuscriptPage() {
  return (
    <EnquiryForm
      kind="Manuscript"
      title="Submit Manuscript"
      subtitle="Share your book or research work details with the Maa Akshara editorial team."
      workLabel="Title of work"
      workPlaceholder="Working title of your book/manuscript"
    />
  );
}

export function BulkOrderPage() {
  return (
    <EnquiryForm
      kind="Bulk Order"
      title="Bulk Orders"
      subtitle="Request institutional or bulk copy pricing for universities, libraries, and book fairs."
      workLabel="Book and quantity"
      workPlaceholder="e.g. Title name — 50 copies"
    />
  );
}
