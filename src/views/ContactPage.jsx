'use client';

import { useState } from 'react';
import { Mail, MapPin, Clock, Send, CheckCircle2, HelpCircle } from 'lucide-react';
import { apiRequest } from '../lib/api.js';
import { useToast } from '../components/Toast.jsx';

const FAQS = [
  {
    q: 'Can I preview a journal before paying?',
    a: 'Yes. Every journal displays its Index / Table of Contents page for free—including paper titles, authors, and page ranges—so you can review the issue before purchasing.',
  },
  {
    q: 'How quickly is access activated after Razorpay payment?',
    a: 'Access is activated automatically the moment our server verifies your Razorpay payment signature. You can immediately open the journal inside the secure reader.',
  },
  {
    q: 'Can I download or print the complete journal PDF?',
    a: 'Digital editions are licensed for browser-based, view-only reading. Download, print, copy, and direct PDF URL access are restricted to protect author copyrights.',
  },
  {
    q: 'Do you offer institutional or bulk library access?',
    a: 'Yes. Send us an enquiry using the form with your institution details and required reader count.',
  },
];

export function ContactPage() {
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const { notify } = useToast();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await apiRequest('/contact', { method: 'POST', body: form });
      notify(res.message || 'Message sent!', 'success');
      setSent(true);
      setForm({ name: '', email: '', subject: '', message: '' });
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="mb-10 rounded-2xl bg-navy px-6 py-10 text-white sm:px-10">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">Get In Touch</p>
        <h1 className="mt-2 font-serif text-3xl font-bold sm:text-4xl">
          Contact Editorial &amp; Support Desk
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-300">
          Have a question about a journal issue, payment verification, manuscript submission, or
          institutional access? Write to us and our team will respond promptly.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <div className="card-editorial p-6 sm:p-8">
            <h2 className="font-serif text-2xl font-bold text-navy dark:text-white">
              Send Us a Message
            </h2>
            <div className="gold-rule mb-6" />

            {sent && (
              <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900 dark:border-emerald-800/50 dark:bg-emerald-950/30 dark:text-emerald-200">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                <span>
                  Your enquiry has been saved and routed to the Maa Akshara editorial desk in the
                  Admin Panel.
                </span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    Full Name
                  </label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Dr. / Prof. / Your name"
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="you@institution.edu"
                    className="input-field"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  Subject
                </label>
                <input
                  required
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  placeholder="Journal access / Manuscript inquiry / Institutional subscription"
                  className="input-field"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  Message
                </label>
                <textarea
                  rows={5}
                  required
                  minLength={10}
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  placeholder="Please share details of your enquiry..."
                  className="input-field resize-y"
                />
              </div>

              <button type="submit" disabled={submitting} className="btn-gold px-6 py-3">
                <Send className="h-4 w-4" />
                {submitting ? 'Sending...' : 'Send Message'}
              </button>
            </form>
          </div>
        </div>

        <div className="lg:col-span-5 space-y-6">
          <div className="card-editorial p-6 space-y-5">
            <h3 className="font-serif text-xl font-bold text-navy dark:text-white">
              Publishing Office
            </h3>
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy text-gold">
                <Mail className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Editorial Email
                </p>
                <p className="text-sm font-medium text-navy dark:text-white">
                  editorial@maaakshara.in
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy text-gold">
                <MapPin className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Publisher
                </p>
                <p className="text-sm font-medium text-navy dark:text-white">
                  Maa Akshara Group of Publications, India
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy text-gold">
                <Clock className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Support Hours
                </p>
                <p className="text-sm font-medium text-navy dark:text-white">
                  Mon – Sat, 10:00 AM – 6:00 PM IST
                </p>
              </div>
            </div>
          </div>

          <div className="card-editorial p-6">
            <h3 className="flex items-center gap-2 font-serif text-xl font-bold text-navy dark:text-white mb-4">
              <HelpCircle className="h-5 w-5 text-gold" />
              Quick Answers
            </h3>
            <div className="space-y-4">
              {FAQS.map((f) => (
                <div key={f.q} className="border-b border-slate-100 pb-3 last:border-0 last:pb-0 dark:border-[#24325a]">
                  <p className="text-sm font-semibold text-navy dark:text-white">{f.q}</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                    {f.a}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
