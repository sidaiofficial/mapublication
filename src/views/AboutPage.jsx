'use client';

import { Link } from '@/lib/nextRouterCompat';
import { BookOpen, Award, ShieldCheck, Users, CheckCircle2, FileCheck2 } from 'lucide-react';

export function AboutPage() {
  return (
    <div>
      <section className="bg-navy py-16 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
            About Maa Akshara Publications
          </p>
          <h1 className="mt-2 font-serif text-4xl font-bold sm:text-5xl">
            Committed to Scholarship &amp; Academic Integrity
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-300">
            <span className="font-devanagari text-gold-light">माँ अक्षरा प्रकाशन</span> — Maa Akshara
            Group of Publications welcomes readers, teachers, librarians, and researchers. Alongside
            books and study resources, we publish peer-reviewed research journals with transparent
            index previews and secure digital access.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-2 items-start">
          <div className="space-y-4">
            <h2 className="font-serif text-3xl font-bold text-navy dark:text-white">
              Our Publishing Mission
            </h2>
            <div className="gold-rule" />
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              We believe academic knowledge thrives when authors receive respectful editorial
              support and readers can discover credible, well-edited scholarship without friction.
              Our digital journal platform brings every volume online with clear bibliographic
              metadata, open Index/Table of Contents previews, and fair journal-wise pricing.
            </p>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              To safeguard authors’ intellectual property and sustain independent peer-reviewed
              publishing, complete issues are delivered inside a browser-based, watermarked
              view-only reader backed by private storage and verified Razorpay payments.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <Link to="/journals" className="btn-gold">
                Browse Journals
              </Link>
              <Link to="/contact" className="btn-outline">
                Contact Editorial Board
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {[
              { icon: BookOpen, label: 'Peer-Reviewed Journals', desc: 'Carefully curated scholarly editions including Libra-Tech World.' },
              { icon: Award, label: 'ISSN & Archiving', desc: 'Structured volume, issue, and bibliographic metadata for citations.' },
              { icon: ShieldCheck, label: 'Copyright Protection', desc: 'Private PDF storage and watermarked view-only access.' },
              { icon: Users, label: 'Author-First Policy', desc: 'Supportive manuscript review, formatting, and publication.' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.label} className="card-editorial p-5">
                  <Icon className="h-6 w-6 text-gold mb-2.5" />
                  <h3 className="font-serif text-lg font-bold text-navy dark:text-white">
                    {item.label}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="border-y border-[#e2e4ea] bg-white py-16 dark:border-[#24325a] dark:bg-[#0e172e]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="text-center max-w-xl mx-auto mb-10">
            <h2 className="font-serif text-3xl font-bold text-navy dark:text-white">
              Editorial Standards &amp; Services
            </h2>
            <div className="gold-rule mx-auto" />
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {[
              {
                icon: FileCheck2,
                title: 'Manuscript Review',
                items: ['Clear submission intake', 'Plagiarism & originality screening', 'Editorial board peer review'],
              },
              {
                icon: BookOpen,
                title: 'Design & Typesetting',
                items: ['Academic formatting standards', 'Custom editorial cover design', 'Structured Table of Contents'],
              },
              {
                icon: ShieldCheck,
                title: 'Secure Digital Distribution',
                items: ['Free Index page for discovery', 'Razorpay payment verification', 'Dynamic user watermarking'],
              },
            ].map((col) => {
              const Icon = col.icon;
              return (
                <div key={col.title} className="card-editorial p-6">
                  <Icon className="h-6 w-6 text-royal dark:text-gold mb-3" />
                  <h3 className="font-serif text-xl font-bold text-navy dark:text-white">
                    {col.title}
                  </h3>
                  <ul className="mt-4 space-y-2 text-sm text-slate-600 dark:text-slate-300">
                    {col.items.map((it) => (
                      <li key={it} className="flex items-start gap-2">
                        <CheckCircle2 className="h-4 w-4 text-gold shrink-0 mt-0.5" />
                        {it}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
