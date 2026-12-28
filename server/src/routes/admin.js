import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { db } from '../lib/db.js';
import { env } from '../config/env.js';
import { extractIndexPreviewPdf } from '../lib/pdfPreview.js';
import {
  sanitizeUser,
  sanitizeJournal,
  slugify,
  isUuid,
  escapeCsvCell,
} from '../lib/security.js';
import {
  uploadPrivatePdf,
  uploadPublicAsset,
  deletePrivatePdf,
} from '../lib/storage.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';
import { validate, asyncHandler } from '../middleware/errorHandler.js';

const router = Router();

// Protect every route in /api/admin
router.use(authenticate, requireAdmin);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 }, // 50 MB max
  fileFilter: (_req, file, cb) => {
    const allowedPdf = ['application/pdf'];
    const allowedImg = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'];
    if (['full_pdf', 'preview_pdf'].includes(file.fieldname)) {
      if (!allowedPdf.includes(file.mimetype)) {
        const err = new Error('Only PDF files are allowed for journal documents.');
        err.status = 400;
        return cb(err);
      }
    } else if (['cover_image', 'preview_image'].includes(file.fieldname)) {
      if (!allowedImg.includes(file.mimetype)) {
        const err = new Error('Only PNG, JPEG, WebP, or SVG images are allowed.');
        err.status = 400;
        return cb(err);
      }
    }
    cb(null, true);
  },
});

const uploadFields = upload.fields([
  { name: 'full_pdf', maxCount: 1 },
  { name: 'preview_pdf', maxCount: 1 },
  { name: 'cover_image', maxCount: 1 },
  { name: 'preview_image', maxCount: 1 },
]);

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

// ── Analytics Overview ────────────────────────────────────────────────────────
router.get(
  '/analytics',
  asyncHandler(async (_req, res) => {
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

    // Revenue by month (last 6 months)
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

    // Sales per journal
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

    // Category distribution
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

    res.json({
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
  })
);

// ── Journals CRUD + File Upload ───────────────────────────────────────────────
router.get(
  '/journals',
  asyncHandler(async (_req, res) => {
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
      journals.map(async (j) => {
        const toc = await db.getJournalToc(j.id);
        return {
          ...sanitizeJournal(j),
          category: catMap.get(j.category_id) || null,
          sales_count: paidCounts.get(j.id) || 0,
          toc,
        };
      })
    );
    res.json({ journals: enriched });
  })
);

router.post(
  '/journals',
  uploadFields,
  asyncHandler(async (req, res) => {
    const body = req.body || {};
    const title = String(body.title || '').trim();
    if (!title) return res.status(400).json({ error: 'Journal title is required.' });

    const baseSlug = slugify(body.slug || `${title}-${body.volume || ''}-${body.issue || ''}-${body.publication_year || ''}`);
    let slug = baseSlug || `journal-${Date.now()}`;
    if (await db.findJournalBySlug(slug)) {
      slug = `${slug}-${Date.now().toString().slice(-4)}`;
    }

    const files = req.files || {};
    let full_pdf_path = '';
    let preview_pdf_path = '';
    let cover_url = String(body.cover_url || '').trim();
    let preview_image_url = String(body.preview_image_url || '').trim();
    let detectedPageCount = Math.max(0, Number(body.page_count || 0));
    const previewPageRequested = Math.max(1, parseInt(body.preview_page, 10) || 1);

    let fullPdfSize = 0;
    let previewPdfSize = 0;

    if (files.full_pdf?.[0]) {
      const f = files.full_pdf[0];
      fullPdfSize = f.buffer.length;
      full_pdf_path = await uploadPrivatePdf(f.buffer, f.originalname);

      // Auto-detect page count & extract ONLY the Index/Preview page PDF if no separate preview was uploaded
      const extracted = await extractIndexPreviewPdf(f.buffer, previewPageRequested);
      if (extracted.pageCount > 0 && detectedPageCount === 0) {
        detectedPageCount = extracted.pageCount;
      }
      if (!files.preview_pdf?.[0] && extracted.previewBuffer) {
        previewPdfSize = extracted.previewBuffer.length;
        preview_pdf_path = await uploadPrivatePdf(
          extracted.previewBuffer,
          `preview-p${extracted.extractedPage}-${f.originalname}`
        );
      }
    }
    if (files.preview_pdf?.[0]) {
      const pf = files.preview_pdf[0];
      previewPdfSize = pf.buffer.length;
      preview_pdf_path = await uploadPrivatePdf(pf.buffer, pf.originalname);
    }
    if (files.cover_image?.[0]) {
      cover_url = await uploadPublicAsset(
        files.cover_image[0].buffer,
        files.cover_image[0].originalname,
        files.cover_image[0].mimetype,
        'covers'
      );
    }
    if (files.preview_image?.[0]) {
      preview_image_url = await uploadPublicAsset(
        files.preview_image[0].buffer,
        files.preview_image[0].originalname,
        files.preview_image[0].mimetype,
        'previews'
      );
    }

    const rawPrice = Number(body.price_inr);
    const priceInr = Number.isFinite(rawPrice) && rawPrice >= 0 ? rawPrice : 99;
    const rawMrp = Number(body.mrp_inr);
    const mrpInr = Number.isFinite(rawMrp) && rawMrp > 0 ? Math.max(rawMrp, priceInr) : priceInr;

    const journal = await db.createJournal({
      title,
      subtitle: String(body.subtitle || '').trim(),
      slug,
      description: String(body.description || '').trim(),
      issn: String(body.issn || '').trim(),
      volume: String(body.volume || '').trim(),
      issue: String(body.issue || '').trim(),
      publication_year: Number(body.publication_year) || new Date().getFullYear(),
      page_count: detectedPageCount,
      language: String(body.language || 'English').trim(),
      publisher: String(body.publisher || 'Maa Akshara Group of Publications').trim(),
      editor_in_chief: String(body.editor_in_chief || '').trim(),
      price_inr: priceInr,
      mrp_inr: mrpInr,
      category_id: isUuid(body.category_id) ? body.category_id : null,
      cover_url,
      preview_image_url,
      preview_pdf_path,
      full_pdf_path,
      is_featured: parseBool(body.is_featured, false),
      is_published: parseBool(body.is_published, true),
      created_by: req.user.id,
    });

    // Keep Supabase journal_files table synchronized with Storage objects
    if (full_pdf_path) {
      await db.registerJournalFile({
        journal_id: journal.id,
        file_kind: 'full_pdf',
        bucket_id: env.privatePdfBucket,
        object_path: full_pdf_path,
        original_name: files.full_pdf[0].originalname,
        mime_type: 'application/pdf',
        size_bytes: fullPdfSize,
        uploaded_by: req.user.id,
      });
    }
    if (preview_pdf_path) {
      await db.registerJournalFile({
        journal_id: journal.id,
        file_kind: 'preview_pdf',
        bucket_id: env.privatePdfBucket,
        object_path: preview_pdf_path,
        original_name: files.preview_pdf?.[0]?.originalname || `index-preview-${files.full_pdf?.[0]?.originalname || 'preview.pdf'}`,
        mime_type: 'application/pdf',
        size_bytes: previewPdfSize,
        uploaded_by: req.user.id,
      });
    }

    const tocItems = parseTocJson(body.toc);
    const toc = tocItems ? await db.replaceJournalToc(journal.id, tocItems) : [];

    res.status(201).json({ journal: { ...sanitizeJournal(journal), toc } });
  })
);

router.put(
  '/journals/:id',
  uploadFields,
  asyncHandler(async (req, res) => {
    const existing = await db.findJournalById(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Journal not found.' });

    const body = req.body || {};
    const files = req.files || {};
    const patch = {};

    const textFields = [
      'title',
      'subtitle',
      'description',
      'issn',
      'volume',
      'issue',
      'language',
      'publisher',
      'editor_in_chief',
      'category_id',
      'cover_url',
      'preview_image_url',
    ];
    for (const f of textFields) {
      if (body[f] !== undefined) {
        const val = String(body[f]).trim();
        patch[f] = f === 'category_id' ? (isUuid(val) ? val : null) : val;
      }
    }
    if (body.publication_year !== undefined) {
      patch.publication_year = Number(body.publication_year) || existing.publication_year;
    }
    if (body.page_count !== undefined) {
      patch.page_count = Math.max(0, Number(body.page_count) || 0);
    }
    if (body.price_inr !== undefined || body.mrp_inr !== undefined) {
      const nextPrice =
        body.price_inr !== undefined
          ? Math.max(0, Number(body.price_inr) || 0)
          : Number(existing.price_inr || 0);
      const rawMrp =
        body.mrp_inr !== undefined ? Number(body.mrp_inr) : Number(existing.mrp_inr || 0);
      patch.price_inr = nextPrice;
      patch.mrp_inr = Number.isFinite(rawMrp) && rawMrp > 0 ? Math.max(rawMrp, nextPrice) : nextPrice;
    }
    if (body.is_featured !== undefined) patch.is_featured = parseBool(body.is_featured);
    if (body.is_published !== undefined) patch.is_published = parseBool(body.is_published);

    const previewPageRequested = Math.max(1, parseInt(body.preview_page, 10) || 1);
    let fullPdfSize = 0;
    let previewPdfSize = 0;

    if (files.full_pdf?.[0]) {
      const f = files.full_pdf[0];
      fullPdfSize = f.buffer.length;
      const nextPdf = await uploadPrivatePdf(f.buffer, f.originalname);
      if (existing.full_pdf_path) await deletePrivatePdf(existing.full_pdf_path);
      patch.full_pdf_path = nextPdf;

      const extracted = await extractIndexPreviewPdf(f.buffer, previewPageRequested);
      if (extracted.pageCount > 0 && (!body.page_count || Number(body.page_count) === 0)) {
        patch.page_count = extracted.pageCount;
      }
      if (!files.preview_pdf?.[0] && extracted.previewBuffer) {
        previewPdfSize = extracted.previewBuffer.length;
        const nextPrev = await uploadPrivatePdf(
          extracted.previewBuffer,
          `preview-p${extracted.extractedPage}-${f.originalname}`
        );
        if (existing.preview_pdf_path) await deletePrivatePdf(existing.preview_pdf_path);
        patch.preview_pdf_path = nextPrev;
      }
    }
    if (files.preview_pdf?.[0]) {
      const pf = files.preview_pdf[0];
      previewPdfSize = pf.buffer.length;
      const nextPrev = await uploadPrivatePdf(pf.buffer, pf.originalname);
      if (existing.preview_pdf_path) await deletePrivatePdf(existing.preview_pdf_path);
      patch.preview_pdf_path = nextPrev;
    }
    if (files.cover_image?.[0]) {
      patch.cover_url = await uploadPublicAsset(
        files.cover_image[0].buffer,
        files.cover_image[0].originalname,
        files.cover_image[0].mimetype,
        'covers'
      );
    }
    if (files.preview_image?.[0]) {
      patch.preview_image_url = await uploadPublicAsset(
        files.preview_image[0].buffer,
        files.preview_image[0].originalname,
        files.preview_image[0].mimetype,
        'previews'
      );
    }

    const updated = await db.updateJournal(existing.id, patch);

    if (patch.full_pdf_path) {
      await db.registerJournalFile({
        journal_id: existing.id,
        file_kind: 'full_pdf',
        bucket_id: env.privatePdfBucket,
        object_path: patch.full_pdf_path,
        original_name: files.full_pdf[0].originalname,
        mime_type: 'application/pdf',
        size_bytes: fullPdfSize,
        uploaded_by: req.user.id,
      });
    }
    if (patch.preview_pdf_path) {
      await db.registerJournalFile({
        journal_id: existing.id,
        file_kind: 'preview_pdf',
        bucket_id: env.privatePdfBucket,
        object_path: patch.preview_pdf_path,
        original_name: files.preview_pdf?.[0]?.originalname || `index-preview-${files.full_pdf?.[0]?.originalname || 'preview.pdf'}`,
        mime_type: 'application/pdf',
        size_bytes: previewPdfSize,
        uploaded_by: req.user.id,
      });
    }

    const tocItems = parseTocJson(body.toc);
    const toc = tocItems
      ? await db.replaceJournalToc(existing.id, tocItems)
      : await db.getJournalToc(existing.id);

    res.json({ journal: { ...sanitizeJournal(updated), toc } });
  })
);

router.delete(
  '/journals/:id',
  asyncHandler(async (req, res) => {
    const existing = await db.findJournalById(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Journal not found.' });
    if (existing.full_pdf_path) await deletePrivatePdf(existing.full_pdf_path);
    if (existing.preview_pdf_path) await deletePrivatePdf(existing.preview_pdf_path);
    await db.deleteJournal(existing.id);
    res.json({ ok: true });
  })
);

// ── Categories CRUD ───────────────────────────────────────────────────────────
const categorySchema = z.object({
  name: z.string().trim().min(2).max(100),
  slug: z.string().trim().max(100).optional(),
  description: z.string().trim().max(500).optional().default(''),
  color: z.string().trim().max(20).optional().default('#1d4ed8'),
  sort_order: z.number().int().min(0).optional().default(0),
});

router.post(
  '/categories',
  validate(categorySchema),
  asyncHandler(async (req, res) => {
    const slug = slugify(req.validated.slug || req.validated.name);
    if (await db.findCategoryBySlug(slug)) {
      return res.status(409).json({ error: 'A category with this slug already exists.' });
    }
    const category = await db.createCategory({ ...req.validated, slug });
    res.status(201).json({ category });
  })
);

router.put(
  '/categories/:id',
  validate(categorySchema.partial()),
  asyncHandler(async (req, res) => {
    const patch = { ...req.validated };
    if (patch.slug) patch.slug = slugify(patch.slug);
    const updated = await db.updateCategory(req.params.id, patch);
    if (!updated) return res.status(404).json({ error: 'Category not found.' });
    res.json({ category: updated });
  })
);

router.delete(
  '/categories/:id',
  asyncHandler(async (req, res) => {
    await db.deleteCategory(req.params.id);
    res.json({ ok: true });
  })
);

// ── Users Management ──────────────────────────────────────────────────────────
router.get(
  '/users',
  asyncHandler(async (_req, res) => {
    const [users, access, subs, payments] = await Promise.all([
      db.listUsers(),
      db.listAllAccess(),
      db.listAllSubscriptions(),
      db.listAllPayments(),
    ]);
    const now = Date.now();
    const enriched = users.map((u) => {
      const userAccess = access.filter((a) => a.user_id === u.id);
      const userPayments = payments.filter((p) => p.user_id === u.id && p.status === 'paid');
      const activeSub = subs.find(
        (s) => s.user_id === u.id && s.status === 'active' && new Date(s.ends_at).getTime() > now
      );
      return {
        ...sanitizeUser(u),
        owned_journal_ids: userAccess.map((a) => a.journal_id),
        total_spent_inr: userPayments.reduce((s, p) => s + Number(p.amount_paise || 0) / 100, 0),
        has_active_subscription: Boolean(activeSub),
      };
    });
    res.json({ users: enriched });
  })
);

router.patch(
  '/users/:id',
  validate(
    z.object({
      role: z.enum(['user', 'admin']).optional(),
      is_active: z.boolean().optional(),
    })
  ),
  asyncHandler(async (req, res) => {
    if (req.params.id === req.user.id && req.validated.is_active === false) {
      return res.status(400).json({ error: 'You cannot suspend your own admin account.' });
    }
    const updated = await db.updateUser(req.params.id, req.validated);
    if (!updated) return res.status(404).json({ error: 'User not found.' });
    res.json({ user: sanitizeUser(updated) });
  })
);

router.post(
  '/users/:id/access',
  validate(z.object({ journal_id: z.string().uuid(), action: z.enum(['grant', 'revoke']) })),
  asyncHandler(async (req, res) => {
    const user = await db.findUserById(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found.' });
    if (req.validated.action === 'grant') {
      await db.grantJournalAccess({
        user_id: user.id,
        journal_id: req.validated.journal_id,
        granted_via: 'admin',
      });
    } else {
      await db.revokeJournalAccess(user.id, req.validated.journal_id);
    }
    res.json({ ok: true });
  })
);

// ── Payments Management & CSV Export ──────────────────────────────────────────
router.get(
  '/payments',
  asyncHandler(async (_req, res) => {
    const [payments, users, journals, plans] = await Promise.all([
      db.listAllPayments(),
      db.listUsers(),
      db.listJournals({ includeUnpublished: true }),
      db.listSubscriptionPlans({ includeInactive: true }),
    ]);
    const userMap = new Map(users.map((u) => [u.id, u]));
    const journalMap = new Map(journals.map((j) => [j.id, j]));
    const planMap = new Map(plans.map((p) => [p.id, p]));

    const items = payments.map(({ razorpay_signature, ...p }) => ({
      ...p,
      user_name: userMap.get(p.user_id)?.full_name || 'Unknown',
      user_email: userMap.get(p.user_id)?.email || '',
      item_title:
        p.payment_type === 'journal'
          ? journalMap.get(p.journal_id)?.title || p.metadata?.journal_title || 'Journal'
          : planMap.get(p.plan_id)?.name || p.metadata?.plan_name || 'Subscription',
    }));
    res.json({ payments: items });
  })
);

router.get(
  '/payments/export.csv',
  asyncHandler(async (_req, res) => {
    const [payments, users, journals, plans] = await Promise.all([
      db.listAllPayments(),
      db.listUsers(),
      db.listJournals({ includeUnpublished: true }),
      db.listSubscriptionPlans({ includeInactive: true }),
    ]);
    const userMap = new Map(users.map((u) => [u.id, u]));
    const journalMap = new Map(journals.map((j) => [j.id, j]));
    const planMap = new Map(plans.map((p) => [p.id, p]));

    const header = [
      'Date',
      'Order ID',
      'Payment ID',
      'Type',
      'Item',
      'Customer Name',
      'Customer Email',
      'Amount (INR)',
      'Status',
      'Verified',
      'Mode',
    ].join(',');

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

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="maa-akshara-payments.csv"');
    res.send([header, ...rows].join('\n'));
  })
);

// ── Subscriptions & Plans Management ──────────────────────────────────────────
router.get(
  '/subscriptions',
  asyncHandler(async (_req, res) => {
    const [plans, subs, users] = await Promise.all([
      db.listSubscriptionPlans({ includeInactive: true }),
      db.listAllSubscriptions(),
      db.listUsers(),
    ]);
    const planMap = new Map(plans.map((p) => [p.id, p]));
    const userMap = new Map(users.map((u) => [u.id, u]));

    res.json({
      plans,
      subscriptions: subs.map((s) => ({
        ...s,
        plan_name: planMap.get(s.plan_id)?.name || 'Plan',
        user_name: userMap.get(s.user_id)?.full_name || 'Unknown',
        user_email: userMap.get(s.user_id)?.email || '',
      })),
    });
  })
);

router.post(
  '/plans',
  validate(
    z.object({
      name: z.string().trim().min(2).max(120),
      description: z.string().trim().max(400).optional().default(''),
      duration_days: z.number().int().min(1).max(3650),
      price_inr: z.number().min(1),
      is_active: z.boolean().optional().default(true),
      features: z.array(z.string()).optional().default([]),
    })
  ),
  asyncHandler(async (req, res) => {
    const plan = await db.createPlan({
      ...req.validated,
      slug: `${slugify(req.validated.name)}-${Date.now().toString().slice(-3)}`,
    });
    res.status(201).json({ plan });
  })
);

router.put(
  '/plans/:id',
  validate(
    z.object({
      name: z.string().trim().min(2).max(120).optional(),
      description: z.string().trim().max(400).optional(),
      duration_days: z.number().int().min(1).max(3650).optional(),
      price_inr: z.number().min(1).optional(),
      is_active: z.boolean().optional(),
      features: z.array(z.string()).optional(),
    })
  ),
  asyncHandler(async (req, res) => {
    const updated = await db.updatePlan(req.params.id, req.validated);
    if (!updated) return res.status(404).json({ error: 'Plan not found.' });
    res.json({ plan: updated });
  })
);

router.patch(
  '/subscriptions/:id',
  validate(z.object({ status: z.enum(['active', 'expired', 'cancelled']) })),
  asyncHandler(async (req, res) => {
    const updated = await db.updateSubscription(req.params.id, req.validated);
    if (!updated) return res.status(404).json({ error: 'Subscription not found.' });
    res.json({ subscription: updated });
  })
);

// ── Contact Enquiries ─────────────────────────────────────────────────────────
router.get(
  '/messages',
  asyncHandler(async (_req, res) => {
    const messages = await db.listContactMessages();
    res.json({ messages });
  })
);

router.patch(
  '/messages/:id',
  validate(z.object({ status: z.enum(['new', 'replied', 'closed']) })),
  asyncHandler(async (req, res) => {
    const updated = await db.updateContactStatus(req.params.id, req.validated.status);
    if (!updated) return res.status(404).json({ error: 'Message not found.' });
    res.json({ message: updated });
  })
);

export default router;
