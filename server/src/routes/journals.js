import { Router } from 'express';
import { z } from 'zod';
import { db } from '../lib/db.js';
import { sanitizeJournal } from '../lib/security.js';
import { getPrivatePdfBuffer } from '../lib/storage.js';
import { optionalAuth } from '../middleware/auth.js';
import { validate, asyncHandler } from '../middleware/errorHandler.js';

const router = Router();

const contactSchema = z.object({
  name: z.string().trim().min(2, 'Name is required').max(120),
  email: z.string().trim().email('Valid email is required').max(160),
  subject: z.string().trim().min(3, 'Subject is required').max(180),
  message: z.string().trim().min(10, 'Message must be at least 10 characters').max(3000),
});

const newsletterSchema = z.object({
  email: z.string().trim().email('Valid email address is required').max(160),
});

// ── Public categories with journal counts ─────────────────────────────────────
router.get(
  '/categories',
  asyncHandler(async (_req, res) => {
    const [categories, journals] = await Promise.all([
      db.listCategories(),
      db.listJournals({ includeUnpublished: false }),
    ]);
    const counts = new Map();
    for (const j of journals) {
      if (j.category_id) counts.set(j.category_id, (counts.get(j.category_id) || 0) + 1);
    }
    res.json({
      categories: categories.map((c) => ({
        ...c,
        journal_count: counts.get(c.id) || 0,
      })),
    });
  })
);

// ── Public subscription plans ─────────────────────────────────────────────────
router.get(
  '/plans',
  asyncHandler(async (_req, res) => {
    const plans = await db.listSubscriptionPlans({ includeInactive: false });
    res.json({ plans });
  })
);

// ── Public journal catalog with filtering, search & sorting ───────────────────
router.get(
  '/journals',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const {
      q = '',
      category = '',
      featured = '',
      year = '',
      sort = 'newest',
      maxPrice = '',
    } = req.query;

    const [categories, journals] = await Promise.all([
      db.listCategories(),
      db.listJournals({ includeUnpublished: false }),
    ]);

    const catById = new Map(categories.map((c) => [c.id, c]));
    const catBySlug = new Map(categories.map((c) => [c.slug, c]));

    let filtered = journals;

    if (category) {
      const cat = catBySlug.get(String(category)) || catById.get(String(category));
      filtered = cat ? filtered.filter((j) => j.category_id === cat.id) : [];
    }

    if (featured === 'true') {
      filtered = filtered.filter((j) => j.is_featured);
    }

    if (year) {
      filtered = filtered.filter((j) => String(j.publication_year) === String(year));
    }

    if (maxPrice !== '' && !Number.isNaN(Number(maxPrice))) {
      filtered = filtered.filter((j) => Number(j.price_inr) <= Number(maxPrice));
    }

    if (String(q).trim()) {
      const needle = String(q).trim().toLowerCase();
      filtered = filtered.filter((j) =>
        [j.title, j.subtitle, j.issn, j.description, j.volume, j.issue, j.language]
          .join(' ')
          .toLowerCase()
          .includes(needle)
      );
    }

    switch (sort) {
      case 'price_asc':
        filtered.sort((a, b) => Number(a.price_inr) - Number(b.price_inr));
        break;
      case 'price_desc':
        filtered.sort((a, b) => Number(b.price_inr) - Number(a.price_inr));
        break;
      case 'popular':
        filtered.sort((a, b) => Number(b.views_count || 0) - Number(a.views_count || 0));
        break;
      case 'title':
        filtered.sort((a, b) => a.title.localeCompare(b.title));
        break;
      default:
        filtered.sort((a, b) => b.created_at.localeCompare(a.created_at));
        break;
    }

    // Resolve access flags for authenticated users
    let accessSet = new Set();
    let hasActiveSub = false;
    const isAdmin = req.user?.role === 'admin';
    if (req.user && !isAdmin) {
      const [grants, sub] = await Promise.all([
        db.listAccessByUser(req.user.id),
        db.getActiveSubscription(req.user.id),
      ]);
      const now = Date.now();
      accessSet = new Set(
        grants
          .filter((g) => !g.expires_at || new Date(g.expires_at).getTime() > now)
          .map((g) => g.journal_id)
      );
      hasActiveSub = Boolean(sub);
    }

    const items = filtered.map((j) => {
      const hasAccess = isAdmin || hasActiveSub || accessSet.has(j.id);
      const source = isAdmin
        ? 'admin'
        : accessSet.has(j.id)
        ? 'purchase'
        : hasActiveSub
        ? 'subscription'
        : null;
      return {
        ...sanitizeJournal(j, { includeAccess: true, hasAccess, accessSource: source }),
        category: catById.get(j.category_id) || null,
      };
    });

    const years = [...new Set(journals.map((j) => j.publication_year))].sort((a, b) => b - a);

    res.json({ journals: items, years });
  })
);

// ── Public journal detail + free Index/TOC preview ────────────────────────────
router.get(
  '/journals/:slug',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const journal =
      (await db.findJournalBySlug(req.params.slug)) ||
      (await db.findJournalById(req.params.slug));

    if (!journal || (!journal.is_published && req.user?.role !== 'admin')) {
      return res.status(404).json({ error: 'Journal not found.' });
    }

    // Increment view counter in background
    db.incrementJournalViews(journal.id).catch(() => {});

    const [categories, toc, access] = await Promise.all([
      db.listCategories(),
      db.getJournalToc(journal.id),
      db.checkJournalAccess(req.user, journal.id),
    ]);

    const category = categories.find((c) => c.id === journal.category_id) || null;

    res.json({
      journal: {
        ...sanitizeJournal(journal, {
          includeAccess: true,
          hasAccess: access.hasAccess,
          accessSource: access.source,
        }),
        category,
        toc,
      },
    });
  })
);

// ── Free Preview PDF endpoint (serves ONLY uploaded preview_pdf_path — never full PDF) ──
router.get(
  '/journals/:slug/preview-pdf',
  asyncHandler(async (req, res) => {
    const journal =
      (await db.findJournalBySlug(req.params.slug)) ||
      (await db.findJournalById(req.params.slug));
    if (!journal || !journal.is_published || !journal.preview_pdf_path) {
      return res.status(404).json({ error: 'No separate preview PDF available for this journal.' });
    }
    const buf = await getPrivatePdfBuffer(journal.preview_pdf_path);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'inline');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.send(buf);
  })
);

// ── Contact form submission ───────────────────────────────────────────────────
router.post(
  '/contact',
  validate(contactSchema),
  asyncHandler(async (req, res) => {
    const message = await db.createContactMessage(req.validated);
    res.status(201).json({
      ok: true,
      id: message.id,
      message: 'Thank you for contacting Maa Akshara Publications. Our editorial desk will respond shortly.',
    });
  })
);

// ── Newsletter signup ─────────────────────────────────────────────────────────
router.post(
  '/newsletter',
  validate(newsletterSchema),
  asyncHandler(async (req, res) => {
    await db.addNewsletterSubscriber(req.validated.email);
    res.status(201).json({ ok: true, message: 'Subscribed to journal releases and announcements.' });
  })
);

export default router;
