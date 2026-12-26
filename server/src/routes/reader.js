import { Router } from 'express';
import { z } from 'zod';
import { env } from '../config/env.js';
import { db } from '../lib/db.js';
import { getPrivatePdfBuffer } from '../lib/storage.js';
import {
  signReaderToken,
  verifyReaderToken,
  sanitizeJournal,
} from '../lib/security.js';
import { authenticate } from '../middleware/auth.js';
import { validate, asyncHandler } from '../middleware/errorHandler.js';

const router = Router();

// ── Issue a short-lived signed Reader Session Token ───────────────────────────
router.post(
  '/session/:slugOrId',
  authenticate,
  asyncHandler(async (req, res) => {
    const journal =
      (await db.findJournalBySlug(req.params.slugOrId)) ||
      (await db.findJournalById(req.params.slugOrId));

    if (!journal || (!journal.is_published && req.user.role !== 'admin')) {
      return res.status(404).json({ error: 'Journal not found.' });
    }

    const access = await db.checkJournalAccess(req.user, journal.id);
    if (!access.hasAccess) {
      return res.status(402).json({
        error: 'Purchase or an active subscription is required to read the complete journal.',
        journal: sanitizeJournal(journal, { includeAccess: true, hasAccess: false }),
      });
    }

    if (!journal.full_pdf_path) {
      return res.status(404).json({ error: 'Full PDF has not been uploaded for this journal yet.' });
    }

    const [toc, logs] = await Promise.all([
      db.getJournalToc(journal.id),
      db.listReadingLogsByUser(req.user.id),
    ]);

    const prevLog = logs.find((l) => l.journal_id === journal.id);
    await db.recordReadingLog(req.user.id, journal.id, prevLog?.last_page || 1);

    const readerToken = signReaderToken({
      userId: req.user.id,
      journalId: journal.id,
      email: req.user.email,
      fullName: req.user.full_name,
    });

    res.json({
      reader_token: readerToken,
      expires_in: env.readerTokenTtlSeconds,
      stream_url: `/api/reader/stream/${journal.id}`,
      journal: {
        ...sanitizeJournal(journal, {
          includeAccess: true,
          hasAccess: true,
          accessSource: access.source,
        }),
        toc,
      },
      last_page: prevLog?.last_page || 1,
      watermark: {
        name: req.user.full_name,
        email: req.user.email,
        user_id: req.user.id.slice(0, 8).toUpperCase(),
        timestamp: new Date().toISOString(),
        publisher: 'MAA AKSHARA PUBLICATIONS',
      },
    });
  })
);

// ── Stream protected PDF bytes (NO direct URL, short-lived token + no-store) ─
router.get(
  '/stream/:journalId',
  asyncHandler(async (req, res) => {
    const authHeader = req.headers.authorization;
    const token =
      req.headers['x-reader-token'] ||
      (authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null) ||
      req.query.token;

    if (!token) {
      return res.status(401).json({ error: 'Reader session token required.' });
    }

    let payload;
    try {
      payload = verifyReaderToken(String(token));
    } catch {
      return res.status(401).json({ error: 'Reader session expired. Please refresh the reader.' });
    }

    if (payload.jid !== req.params.journalId) {
      return res.status(403).json({ error: 'Reader token does not match requested journal.' });
    }

    const user = await db.findUserById(payload.sub);
    if (!user || !user.is_active) {
      return res.status(403).json({ error: 'Account inactive or revoked.' });
    }

    const journal = await db.findJournalById(req.params.journalId);
    if (!journal || !journal.full_pdf_path) {
      return res.status(404).json({ error: 'Journal PDF not available.' });
    }

    const access = await db.checkJournalAccess(user, journal.id);
    if (!access.hasAccess) {
      return res.status(403).json({ error: 'Access to this journal is no longer active.' });
    }

    const pdfBuffer = await getPrivatePdfBuffer(journal.full_pdf_path);

    // Defensive response headers to discourage caching, saving, or embedding elsewhere
    res.setHeader('Content-Type', 'application/octet-stream'); // Discourages native PDF plugin takeover
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Disposition', 'inline');
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
    res.setHeader('Content-Length', pdfBuffer.length);
    res.send(pdfBuffer);
  })
);

// ── Save reading progress ─────────────────────────────────────────────────────
router.post(
  '/progress/:journalId',
  authenticate,
  validate(z.object({ last_page: z.number().int().min(1).max(2000) })),
  asyncHandler(async (req, res) => {
    const access = await db.checkJournalAccess(req.user, req.params.journalId);
    if (!access.hasAccess) {
      return res.status(403).json({ error: 'Access denied.' });
    }
    const log = await db.recordReadingLog(req.user.id, req.params.journalId, req.validated.last_page);
    res.json({ ok: true, log });
  })
);

export default router;
