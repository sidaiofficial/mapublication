'use client';

import { useParams, Link } from '@/lib/nextRouterCompat';
import { ArrowLeft } from 'lucide-react';

const POLICIES = {
  privacy: {
    title: 'Privacy Policy',
    body: [
      'Maa Akshara Group of Publications collects only the account information needed to authenticate your reading access, verify payments, and respond to editorial enquiries (name, email, phone, and optional institution).',
      'Passwords are stored using salted cryptographic hashing. Card, UPI, and net-banking details are processed directly by Razorpay and are never stored on our servers.',
      'To protect author copyrights, reading session watermarks include your registered name and email inside the view-only PDF reader.',
    ],
  },
  terms: {
    title: 'Terms & Conditions',
    body: [
      'Purchasing a journal issue or subscribing to a Scholar Pass grants a personal, non-transferable, view-only license to read the content through the Maa Akshara browser reader.',
      'Sharing account credentials, attempting to extract or bypass reader protections, or redistributing journal pages violates these terms and may result in account suspension.',
      'Prices are listed in INR and processed through Razorpay. Access is activated only after server-side signature verification.',
    ],
  },
  refund: {
    title: 'Refund & Cancellation Policy',
    body: [
      'Because digital journal editions grant immediate access upon payment verification, completed purchases are generally non-refundable.',
      'If a payment was debited from your bank account without activating access (duplicate or failed settlement), please contact editorial@maaakshara.in with your Razorpay Order ID and we will verify and resolve or refund within 5–7 business days.',
    ],
  },
  shipping: {
    title: 'Shipping Policy',
    body: [
      'Digital research journals are read securely online inside the Maa Akshara browser reader, so no physical shipping is required and access activates instantly after payment verification.',
      'Delivery terms, courier partners, and dispatch timelines for printed books and bulk orders will be finalized and published here before print checkout goes live.',
    ],
  },
  copyright: {
    title: 'Copyright & View-Only Access Notice',
    body: [
      'All research papers, editorial content, covers, and journal compilations remain the intellectual property of Maa Akshara Group of Publications and the respective authors.',
      'Paid editions are delivered via private storage streaming, canvas rendering, and dynamic watermarking to discourage downloading, printing, and unauthorized copying. No browser-based viewer can physically prevent analog photography or OS-level screen capture, so all readers remain legally bound by copyright law.',
    ],
  },
};

export function PolicyPage() {
  const { type } = useParams();
  const policy = POLICIES[type] || POLICIES.terms;

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <Link to="/" className="mb-6 inline-flex items-center gap-1.5 text-sm text-royal hover:text-gold dark:text-gold">
        <ArrowLeft className="h-4 w-4" /> Back to Home
      </Link>
      <div className="card-editorial p-8 space-y-4">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-dark dark:text-gold">
          Maa Akshara Publications
        </p>
        <h1 className="font-serif text-3xl font-bold text-navy dark:text-white">{policy.title}</h1>
        <div className="gold-rule mb-4" />
        {policy.body.map((para, i) => (
          <p key={i} className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {para}
          </p>
        ))}
      </div>
    </div>
  );
}
