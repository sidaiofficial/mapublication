import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/server/db';
import { env } from '@/lib/server/env';
import { extractIndexPreviewPdf } from '@/lib/server/pdfPreview';
import {
  sanitizeUser,
  sanitizeJournal,
  slugify,
  isUuid,
  escapeCsvCell,
} from '@/lib/server/security';
import {
  uploadPrivatePdf,
  uploadPublicAsset,
  deletePrivatePdf,
} from '@/lib/server/storage';
import { requireAdminUser, handleApiError } from '@/lib/server/nextAuth';

export const dynamic = 'force-dynamic';

function parseBool(v, fallback = false) {
  if (typeof v === 'boolean') return v;
  if (v === 'true' || v === '1' || v === 'on') return true;
  if (v === 'false' || v === '0') return false;
  return fallback;
}

function parseTocJson(raw) {
  if (!raw) return null;
  if (Array.isArray(raw)) return raw;
  try {
    const parsed = JSON.parse(String(raw));
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

async function fileToBuffer(entry) {
  if (!entry || typeof entry === 'string' || typeof entry.arrayBuffer !== 'function') return null;
  if (!entry.size) return null;
  const ab = await entry.arrayBuffer();
  return {
    buffer: Buffer.from(ab),
    originalname: entry.name || 'upload',
    mimetype: entry.type || 'application/octet-stream',
    size: entry.size,
  };
}

function validateUpload(file, kind) {
  if (!file) return null;
  if (file.size > 50 * 1024 * 1024) {
    const err = new Error('Uploaded file exceeds 50 MB limit.');
    err.status = 413;
    throw err;
  }
  if (kind === 'pdf' && file.mimetype !== 'application/pdf') {
    const err = new Error('Only PDF files are allowed for journal documents.');
    err.status = 400;
    throw err;
  }
  if (
    kind === 'image' &&
    !['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'].includes(file.mimetype)
  ) {
    const err = new Error('Only PNG, JPEG, WebP, or SVG images are allowed.');
    err.status = 400;
    throw err;
  }
  return file;
}

async function handleGet(segments) {
  const [resource, sub] = segments;

  if (resource === 'analytics' && !sub) {
    const [journals, categories, users, payments, subscriptions, plans, messages] =
      await Promise.all([
        db.listJournals({ includeUnpublished: true }),
        db.listCategories(),
        db.listUsers(),
        db.listAllPayments(),
        db.listAllSubscriptions(),
        db.listSubscriptionPlans({ includeInactive: true }),
        db.listContactMessages(),
      ]);

    const paidPayments = payments.filter((p) => p.status === 'paid');
    const totalRevenueInr = paidPayments.reduce(
      (sum, p) => sum + Number(p.amount_paise || 0) / 100,
      0
    );
    const now = Date.now();
    const activeSubscriptions = subscriptions.filter(
      (s) => s.status === 'active' && new Date(s.ends_at).getTime() > now
    ).length;

    const monthBuckets = new Map();
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setDate(1);
      d.setMonth(d.getMonth() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleString('en-IN', { month: 'short', year: '2-digit' });
      monthBuckets.set(key, { key, label, revenue: 0, orders: 0 });
    }
    for (const p of paidPayments) {
      const d = new Date(p.created_at);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      if (monthBuckets.has(key)) {
        const b = monthBuckets.get(key);
        b.revenue += Number(p.amount_paise || 0) / 100;
        b.orders += 1;
      }
    }

    const journalMap = new Map(journals.map((j) => [j.id, j]));
    const salesByJournal = new Map();
    for (const p of paidPayments) {
      if (p.journal_id) {
        const entry = salesByJournal.get(p.journal_id) || { sales: 0, revenue: 0 };
        entry.sales += 1;
        entry.revenue += Number(p.amount_paise || 0) / 100;
        salesByJournal.set(p.journal_id, entry);
      }
    }
    const topJournals = journals
      .map((j) => ({
        id: j.id,
        title: j.title,
        price_inr: Number(j.price_inr),
        views: Number(j.views_count || 0),
        sales: salesByJournal.get(j.id)?.sales || 0,
        revenue: salesByJournal.get(j.id)?.revenue || 0,
      }))
      .sort((a, b) => b.revenue - a.revenue || b.views - a.views)
      .slice(0, 6);

    const categoryStats = categories.map((c) => {
      const catJournals = journals.filter((j) => j.category_id === c.id);
      return {
        name: c.name,
        color: c.color,
        journals: catJournals.length,
        views: catJournals.reduce((s, j) => s + Number(j.views_count || 0), 0),
      };
    });

    const userMap = new Map(users.map((u) => [u.id, u]));
    const planMap = new Map(plans.map((p) => [p.id, p]));
    const recentPayments = payments.slice(0, 8).map(({ razorpay_signature, ...p }) => ({
      ...p,
      user_name: userMap.get(p.user_id)?.full_name || 'Unknown',
      user_email: userMap.get(p.user_id)?.email || '',
      item_title:
        p.payment_type === 'journal'
          ? journalMap.get(p.journal_id)?.title || p.metadata?.journal_title || 'Journal'
          : planMap.get(p.plan_id)?.name || p.metadata?.plan_name || 'Subscription',
    }));

    return NextResponse.json({
      kpis: {
        total_revenue_inr: totalRevenueInr,
        total_paid_orders: paidPayments.length,
        total_users: users.length,
        total_journals: journals.length,
        published_journals: journals.filter((j) => j.is_published).length,
        active_subscriptions: activeSubscriptions,
        unread_messages: messages.filter((m) => m.status === 'new').length,
        total_views: journals.reduce((s, j) => s + Number(j.views_count || 0), 0),
      },
      revenue_series: Array.from(monthBuckets.values()),
      top_journals: topJournals,
      category_stats: categoryStats,
      recent_payments: recentPayments,
    });
  }

  if (resource === 'journals' && !sub) {
    const [journals, categories, payments] = await Promise.all([
      db.listJournals({ includeUnpublished: true }),
      db.listCategories(),
      db.listAllPayments(),
    ]);
    const catMap = new Map(categories.map((c) => [c.id, c]));
    const paidCounts = new Map();
    for (const p of payments) {
      if (p.status === 'paid' && p.journal_id) {
        paidCounts.set(p.journal_id, (paidCounts.get(p.journal_id) || 0) + 1);
      }
    }
    const enriched = await Promise.all(
      journals.map(async (j) => ({
        ...sanitizeJournal(j),
        category: catMap.get(j.category_id) || null,
        sales_count: paidCounts.get(j.id) || 0,
        toc: await db.getJournalToc(j.id),
      }))
    );
    return NextResponse.json({ journals: enriched });
  }

  if (resource === 'users' && !sub) {
    const [users, access, subs, payments] = await Promise.all([
      db.listUsers(),
      db.listAllAccess(),
      db.listAllSubscriptions(),
      db.listAllPayments(),
    ]);
    const now = Date.now();
    return NextResponse.json({
      users: users.map((u) => ({
        ...sanitizeUser(u),
        owned_journal_ids: access.filter((a) => a.user_id === u.id).map((a) => a.journal_id),
        total_spent_inr: payments
          .filter((p) => p.user_id === u.id && p.status === 'paid')
          .reduce((s, p) => s + Number(p.amount_paise || 0) / 100, 0),
        has_active_subscription: subs.some(
          (s) => s.user_id === u.id && s.status === 'active' && new Date(s.ends_at).getTime() > now
        ),
      })),
    });
  }

  if (resource === 'payments') {
    const [payments, users, journals, plans] = await Promise.all([
      db.listAllPayments(),
      db.listUsers(),
      db.listJournals({ includeUnpublished: true }),
      db.listSubscriptionPlans({ includeInactive: true }),
    ]);
    const userMap = new Map(users.map((u) => [u.id, u]));
    const journalMap = new Map(journals.map((j) => [j.id, j]));
    const planMap = new Map(plans.map((p) => [p.id, p]));

    if (sub === 'export.csv') {
      const header = ['Date','Order ID','Payment ID','Type','Item','Customer Name','Customer Email','Amount (INR)','Status','Verified','Mode'].join(',');
      const rows = payments.map((p) => {
        const item =
          p.payment_type === 'journal'
            ? journalMap.get(p.journal_id)?.title || p.metadata?.journal_title || ''
            : planMap.get(p.plan_id)?.name || p.metadata?.plan_name || '';
        return [
          p.created_at,
          p.razorpay_order_id,
          p.razorpay_payment_id || '',
          p.payment_type,
          item,
          userMap.get(p.user_id)?.full_name || '',
          userMap.get(p.user_id)?.email || '',
          (Number(p.amount_paise || 0) / 100).toFixed(2),
          p.status,
          p.is_verified ? 'Yes' : 'No',
          p.mode,
        ]
          .map(escapeCsvCell)
          .join(',');
      });
      return new NextResponse([header, ...rows].join('\n'), {
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': 'attachment; filename="maa-akshara-payments.csv"',
        },
      });
    }

    return NextResponse.json({
      payments: payments.map(({ razorpay_signature, ...p }) => ({
        ...p,
        user_name: userMap.get(p.user_id)?.full_name || 'Unknown',
        user_email: userMap.get(p.user_id)?.email || '',
        item_title:
          p.payment_type === 'journal'
            ? journalMap.get(p.journal_id)?.title || p.metadata?.journal_title || 'Journal'
            : planMap.get(p.plan_id)?.name || p.metadata?.plan_name || 'Subscription',
      })),
    });
  }

  if (resource === 'subscriptions' && !sub) {
    const [plans, subs, users] = await Promise.all([
      db.listSubscriptionPlans({ includeInactive: true }),
      db.listAllSubscriptions(),
      db.listUsers(),
    ]);
    const planMap = new Map(plans.map((p) => [p.id, p]));
    const userMap = new Map(users.map((u) => [u.id, u]));
    return NextResponse.json({
      plans,
      subscriptions: subs.map((s) => ({
        ...s,
        plan_name: planMap.get(s.plan_id)?.name || 'Plan',
        user_name: userMap.get(s.user_id)?.full_name || 'Unknown',
        user_email: userMap.get(s.user_id)?.email || '',
      })),
    });
  }

  if (resource === 'messages' && !sub) {
    return NextResponse.json({ messages: await db.listContactMessages() });
  }

  return NextResponse.json({ error: 'Admin endpoint not found.' }, { status: 404 });
}

export async function GET(req, { params }) {
  try {
    const { error } = await requireAdminUser(req);
    if (error) return error;
    const { path: segments } = await params;
    return await handleGet(segments || []);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req, { params }) {
  try {
    const { user, error } = await requireAdminUser(req);
    if (error) return error;
    const [resource, id, sub] = (await params).path || [];

    if (resource === 'journals' && !id) {
      const fd = await req.formData();
      const title = String(fd.get('title') || '').trim();
      if (!title) return NextResponse.json({ error: 'Journal title is required.' }, { status: 400 });

      const baseSlug = slugify(
        fd.get('slug') || `${title}-${fd.get('volume') || ''}-${fd.get('issue') || ''}-${fd.get('publication_year') || ''}`
      );
      let slug = baseSlug || `journal-${Date.now()}`;
      if (await db.findJournalBySlug(slug)) slug = `${slug}-${Date.now().toString().slice(-4)}`;

      const fullPdf = validateUpload(await fileToBuffer(fd.get('full_pdf')), 'pdf');
      const prevPdf = validateUpload(await fileToBuffer(fd.get('preview_pdf')), 'pdf');
      const coverImg = validateUpload(await fileToBuffer(fd.get('cover_image')), 'image');
      const prevImg = validateUpload(await fileToBuffer(fd.get('preview_image')), 'image');

      let full_pdf_path = '';
      let preview_pdf_path = '';
      let cover_url = String(fd.get('cover_url') || '').trim();
      let preview_image_url = String(fd.get('preview_image_url') || '').trim();
      let page_count = Math.max(0, Number(fd.get('page_count') || 0));
      const previewPageRequested = Math.max(1, parseInt(fd.get('preview_page'), 10) || 1);
      let fullSize = 0;
      let prevSize = 0;

      if (fullPdf) {
        fullSize = fullPdf.size;
        full_pdf_path = await uploadPrivatePdf(fullPdf.buffer, fullPdf.originalname);
        const extracted = await extractIndexPreviewPdf(fullPdf.buffer, previewPageRequested);
        if (extracted.pageCount > 0 && page_count === 0) page_count = extracted.pageCount;
        if (!prevPdf && extracted.previewBuffer) {
          prevSize = extracted.previewBuffer.length;
          preview_pdf_path = await uploadPrivatePdf(
            extracted.previewBuffer,
            `preview-p${extracted.extractedPage}-${fullPdf.originalname}`
          );
        }
      }
      if (prevPdf) {
        prevSize = prevPdf.size;
        preview_pdf_path = await uploadPrivatePdf(prevPdf.buffer, prevPdf.originalname);
      }
      if (coverImg) {
        cover_url = await uploadPublicAsset(coverImg.buffer, coverImg.originalname, coverImg.mimetype, 'covers');
      }
      if (prevImg) {
        preview_image_url = await uploadPublicAsset(prevImg.buffer, prevImg.originalname, prevImg.mimetype, 'previews');
      }

      const rawPrice = Number(fd.get('price_inr'));
      const price_inr = Number.isFinite(rawPrice) && rawPrice >= 0 ? rawPrice : 99;
      const rawMrp = Number(fd.get('mrp_inr'));
      const mrp_inr = Number.isFinite(rawMrp) && rawMrp > 0 ? Math.max(rawMrp, price_inr) : price_inr;
      const catVal = String(fd.get('category_id') || '').trim();

      const journal = await db.createJournal({
        title,
        subtitle: String(fd.get('subtitle') || '').trim(),
        slug,
        description: String(fd.get('description') || '').trim(),
        issn: String(fd.get('issn') || '').trim(),
        volume: String(fd.get('volume') || '').trim(),
        issue: String(fd.get('issue') || '').trim(),
        publication_year: Number(fd.get('publication_year')) || new Date().getFullYear(),
        page_count,
        language: String(fd.get('language') || 'English').trim(),
        publisher: String(fd.get('publisher') || 'Maa Akshara Group of Publications').trim(),
        editor_in_chief: String(fd.get('editor_in_chief') || '').trim(),
        price_inr,
        mrp_inr,
        category_id: isUuid(catVal) ? catVal : null,
        cover_url,
        preview_image_url,
        preview_pdf_path,
        full_pdf_path,
        is_featured: parseBool(fd.get('is_featured'), false),
        is_published: parseBool(fd.get('is_published'), true),
        created_by: user.id,
      });

      if (full_pdf_path) {
        await db.registerJournalFile({
          journal_id: journal.id,
          file_kind: 'full_pdf',
          bucket_id: env.privatePdfBucket,
          object_path: full_pdf_path,
          original_name: fullPdf.originalname,
          mime_type: 'application/pdf',
          size_bytes: fullSize,
          uploaded_by: user.id,
        });
      }
      if (preview_pdf_path) {
        await db.registerJournalFile({
          journal_id: journal.id,
          file_kind: 'preview_pdf',
          bucket_id: env.privatePdfBucket,
          object_path: preview_pdf_path,
          original_name: prevPdf?.originalname || `index-preview-${fullPdf?.originalname || 'preview.pdf'}`,
          mime_type: 'application/pdf',
          size_bytes: prevSize,
          uploaded_by: user.id,
        });
      }

      const tocItems = parseTocJson(fd.get('toc'));
      const toc = tocItems ? await db.replaceJournalToc(journal.id, tocItems) : [];
      return NextResponse.json({ journal: { ...sanitizeJournal(journal), toc } }, { status: 201 });
    }

    if (resource === 'categories' && !id) {
      const schema = z.object({
        name: z.string().trim().min(2).max(100),
        slug: z.string().trim().max(100).optional(),
        description: z.string().trim().max(500).optional().default(''),
        color: z.string().trim().max(20).optional().default('#1d4ed8'),
        sort_order: z.number().int().min(0).optional().default(0),
      });
      const validated = schema.parse(await req.json());
      const slug = slugify(validated.slug || validated.name);
      if (await db.findCategoryBySlug(slug)) {
        return NextResponse.json({ error: 'A category with this slug already exists.' }, { status: 409 });
      }
      return NextResponse.json({ category: await db.createCategory({ ...validated, slug }) }, { status: 201 });
    }

    if (resource === 'users' && id && sub === 'access') {
      const { journal_id, action } = z
        .object({ journal_id: z.string().uuid(), action: z.enum(['grant', 'revoke']) })
        .parse(await req.json());
      const targetUser = await db.findUserById(id);
      if (!targetUser) return NextResponse.json({ error: 'User not found.' }, { status: 404 });
      if (action === 'grant') {
        await db.grantJournalAccess({ user_id: targetUser.id, journal_id, granted_via: 'admin' });
      } else {
        await db.revokeJournalAccess(targetUser.id, journal_id);
      }
      return NextResponse.json({ ok: true });
    }

    if (resource === 'plans' && !id) {
      const validated = z
        .object({
          name: z.string().trim().min(2).max(120),
          description: z.string().trim().max(400).optional().default(''),
          duration_days: z.number().int().min(1).max(3650),
          price_inr: z.number().min(1),
          is_active: z.boolean().optional().default(true),
          features: z.array(z.string()).optional().default([]),
        })
        .parse(await req.json());
      const plan = await db.createPlan({
        ...validated,
        slug: `${slugify(validated.name)}-${Date.now().toString().slice(-3)}`,
      });
      return NextResponse.json({ plan }, { status: 201 });
    }

    return NextResponse.json({ error: 'Admin endpoint not found.' }, { status: 404 });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PUT(req, { params }) {
  try {
    const { user, error } = await requireAdminUser(req);
    if (error) return error;
    const [resource, id] = (await params).path || [];

    if (resource === 'journals' && id) {
      const existing = await db.findJournalById(id);
      if (!existing) return NextResponse.json({ error: 'Journal not found.' }, { status: 404 });
      const fd = await req.formData();
      const patch = {};
      for (const f of ['title','subtitle','description','issn','volume','issue','language','publisher','editor_in_chief','category_id','cover_url','preview_image_url']) {
        if (fd.has(f)) {
          const v = String(fd.get(f) || '').trim();
          patch[f] = f === 'category_id' ? (isUuid(v) ? v : null) : v;
        }
      }
      if (fd.has('publication_year')) patch.publication_year = Number(fd.get('publication_year')) || existing.publication_year;
      if (fd.has('page_count')) patch.page_count = Math.max(0, Number(fd.get('page_count')) || 0);
      if (fd.has('price_inr') || fd.has('mrp_inr')) {
        const nextPrice = fd.has('price_inr') ? Math.max(0, Number(fd.get('price_inr')) || 0) : Number(existing.price_inr || 0);
        const rawMrp = fd.has('mrp_inr') ? Number(fd.get('mrp_inr')) : Number(existing.mrp_inr || 0);
        patch.price_inr = nextPrice;
        patch.mrp_inr = Number.isFinite(rawMrp) && rawMrp > 0 ? Math.max(rawMrp, nextPrice) : nextPrice;
      }
      if (fd.has('is_featured')) patch.is_featured = parseBool(fd.get('is_featured'));
      if (fd.has('is_published')) patch.is_published = parseBool(fd.get('is_published'));

      const fullPdf = validateUpload(await fileToBuffer(fd.get('full_pdf')), 'pdf');
      const prevPdf = validateUpload(await fileToBuffer(fd.get('preview_pdf')), 'pdf');
      const coverImg = validateUpload(await fileToBuffer(fd.get('cover_image')), 'image');
      const prevImg = validateUpload(await fileToBuffer(fd.get('preview_image')), 'image');
      const previewPageRequested = Math.max(1, parseInt(fd.get('preview_page'), 10) || 1);

      if (fullPdf) {
        const nextPdf = await uploadPrivatePdf(fullPdf.buffer, fullPdf.originalname);
        if (existing.full_pdf_path) await deletePrivatePdf(existing.full_pdf_path);
        patch.full_pdf_path = nextPdf;
        const extracted = await extractIndexPreviewPdf(fullPdf.buffer, previewPageRequested);
        if (extracted.pageCount > 0 && !Number(fd.get('page_count'))) patch.page_count = extracted.pageCount;
        if (!prevPdf && extracted.previewBuffer) {
          const nextPrev = await uploadPrivatePdf(extracted.previewBuffer, `preview-p${extracted.extractedPage}-${fullPdf.originalname}`);
          if (existing.preview_pdf_path) await deletePrivatePdf(existing.preview_pdf_path);
          patch.preview_pdf_path = nextPrev;
          await db.registerJournalFile({
            journal_id: existing.id,
            file_kind: 'preview_pdf',
            bucket_id: env.privatePdfBucket,
            object_path: nextPrev,
            original_name: `index-preview-${fullPdf.originalname}`,
            mime_type: 'application/pdf',
            size_bytes: extracted.previewBuffer.length,
            uploaded_by: user.id,
          });
        }
        await db.registerJournalFile({
          journal_id: existing.id,
          file_kind: 'full_pdf',
          bucket_id: env.privatePdfBucket,
          object_path: nextPdf,
          original_name: fullPdf.originalname,
          mime_type: 'application/pdf',
          size_bytes: fullPdf.size,
          uploaded_by: user.id,
        });
      }
      if (prevPdf) {
        const nextPrev = await uploadPrivatePdf(prevPdf.buffer, prevPdf.originalname);
        if (existing.preview_pdf_path) await deletePrivatePdf(existing.preview_pdf_path);
        patch.preview_pdf_path = nextPrev;
        await db.registerJournalFile({
          journal_id: existing.id,
          file_kind: 'preview_pdf',
          bucket_id: env.privatePdfBucket,
          object_path: nextPrev,
          original_name: prevPdf.originalname,
          mime_type: 'application/pdf',
          size_bytes: prevPdf.size,
          uploaded_by: user.id,
        });
      }
      if (coverImg) {
        patch.cover_url = await uploadPublicAsset(coverImg.buffer, coverImg.originalname, coverImg.mimetype, 'covers');
      }
      if (prevImg) {
        patch.preview_image_url = await uploadPublicAsset(prevImg.buffer, prevImg.originalname, prevImg.mimetype, 'previews');
      }

      const updated = await db.updateJournal(existing.id, patch);
      const tocItems = parseTocJson(fd.get('toc'));
      const toc = tocItems ? await db.replaceJournalToc(existing.id, tocItems) : await db.getJournalToc(existing.id);
      return NextResponse.json({ journal: { ...sanitizeJournal(updated), toc } });
    }

    if (resource === 'categories' && id) {
      const body = await req.json();
      if (body.slug) body.slug = slugify(body.slug);
      const updated = await db.updateCategory(id, body);
      if (!updated) return NextResponse.json({ error: 'Category not found.' }, { status: 404 });
      return NextResponse.json({ category: updated });
    }

    if (resource === 'plans' && id) {
      const updated = await db.updatePlan(id, await req.json());
      if (!updated) return NextResponse.json({ error: 'Plan not found.' }, { status: 404 });
      return NextResponse.json({ plan: updated });
    }

    return NextResponse.json({ error: 'Admin endpoint not found.' }, { status: 404 });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(req, { params }) {
  try {
    const { user, error } = await requireAdminUser(req);
    if (error) return error;
    const [resource, id] = (await params).path || [];

    if (resource === 'users' && id) {
      const body = z.object({ role: z.enum(['user', 'admin']).optional(), is_active: z.boolean().optional() }).parse(await req.json());
      if (id === user.id && body.is_active === false) {
        return NextResponse.json({ error: 'You cannot suspend your own admin account.' }, { status: 400 });
      }
      const updated = await db.updateUser(id, body);
      if (!updated) return NextResponse.json({ error: 'User not found.' }, { status: 404 });
      return NextResponse.json({ user: sanitizeUser(updated) });
    }

    if (resource === 'subscriptions' && id) {
      const body = z.object({ status: z.enum(['active', 'expired', 'cancelled']) }).parse(await req.json());
      const updated = await db.updateSubscription(id, body);
      if (!updated) return NextResponse.json({ error: 'Subscription not found.' }, { status: 404 });
      return NextResponse.json({ subscription: updated });
    }

    if (resource === 'messages' && id) {
      const body = z.object({ status: z.enum(['new', 'replied', 'closed']) }).parse(await req.json());
      const updated = await db.updateContactStatus(id, body.status);
      if (!updated) return NextResponse.json({ error: 'Message not found.' }, { status: 404 });
      return NextResponse.json({ message: updated });
    }

    return NextResponse.json({ error: 'Admin endpoint not found.' }, { status: 404 });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(req, { params }) {
  try {
    const { error } = await requireAdminUser(req);
    if (error) return error;
    const [resource, id] = (await params).path || [];

    if (resource === 'journals' && id) {
      const existing = await db.findJournalById(id);
      if (!existing) return NextResponse.json({ error: 'Journal not found.' }, { status: 404 });
      if (existing.full_pdf_path) await deletePrivatePdf(existing.full_pdf_path);
      if (existing.preview_pdf_path) await deletePrivatePdf(existing.preview_pdf_path);
      await db.deleteJournal(existing.id);
      return NextResponse.json({ ok: true });
    }

    if (resource === 'categories' && id) {
      await db.deleteCategory(id);
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: 'Admin endpoint not found.' }, { status: 404 });
  } catch (err) {
    return handleApiError(err);
  }
}
