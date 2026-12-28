import { NextResponse } from 'next/server';
import { z } from 'zod';
import { env } from '@/lib/server/env';
import { db } from '@/lib/server/db';
import { getPrivatePdfBuffer } from '@/lib/server/storage';
import {
  signReaderToken,
  verifyReaderToken,
  sanitizeJournal,
} from '@/lib/server/security';
import { requireUser, handleApiError } from '@/lib/server/nextAuth';

export const dynamic = 'force-dynamic';

export async function POST(req, { params }) {
  try {
    const { action, id } = await params;
    const { user, error } = await requireUser(req);
    if (error) return error;

    if (action === 'session') {
      const journal = (await db.findJournalBySlug(id)) || (await db.findJournalById(id));
      if (!journal || (!journal.is_published && user.role !== 'admin')) {
        return NextResponse.json({ error: 'Journal not found.' }, { status: 404 });
      }
      const access = await db.checkJournalAccess(user, journal.id);
      if (!access.hasAccess) {
        return NextResponse.json(
          {
            error: 'Purchase or an active subscription is required to read the complete journal.',
            journal: sanitizeJournal(journal, { includeAccess: true, hasAccess: false }),
          },
          { status: 402 }
        );
      }
      if (!journal.full_pdf_path) {
        return NextResponse.json(
          { error: 'Full PDF has not been uploaded for this journal yet.' },
          { status: 404 }
        );
      }
      const [toc, logs] = await Promise.all([
        db.getJournalToc(journal.id),
        db.listReadingLogsByUser(user.id),
      ]);
      const prevLog = logs.find((l) => l.journal_id === journal.id);
      await db.recordReadingLog(user.id, journal.id, prevLog?.last_page || 1);

      const readerToken = signReaderToken({
        userId: user.id,
        journalId: journal.id,
        email: user.email,
        fullName: user.full_name,
      });

      return NextResponse.json({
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
          name: user.full_name,
          email: user.email,
          user_id: user.id.slice(0, 8).toUpperCase(),
          timestamp: new Date().toISOString(),
          publisher: 'MAA AKSHARA PUBLICATIONS',
        },
      });
    }

    if (action === 'progress') {
      const access = await db.checkJournalAccess(user, id);
      if (!access.hasAccess) {
        return NextResponse.json({ error: 'Access denied.' }, { status: 403 });
      }
      const { last_page } = z.object({ last_page: z.number().int().min(1).max(2000) }).parse(
        await req.json()
      );
      const log = await db.recordReadingLog(user.id, id, last_page);
      return NextResponse.json({ ok: true, log });
    }

    return NextResponse.json({ error: 'API endpoint not found.' }, { status: 404 });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function GET(req, { params }) {
  try {
    const { action, id } = await params;
    if (action !== 'stream') {
      return NextResponse.json({ error: 'API endpoint not found.' }, { status: 404 });
    }

    const authHeader = req.headers.get('authorization');
    const token =
      req.headers.get('x-reader-token') ||
      (authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null) ||
      req.nextUrl.searchParams.get('token');

    if (!token) {
      return NextResponse.json({ error: 'Reader session token required.' }, { status: 401 });
    }

    let payload;
    try {
      payload = verifyReaderToken(String(token));
    } catch {
      return NextResponse.json(
        { error: 'Reader session expired. Please refresh the reader.' },
        { status: 401 }
      );
    }

    if (payload.jid !== id) {
      return NextResponse.json(
        { error: 'Reader token does not match requested journal.' },
        { status: 403 }
      );
    }

    const user = await db.findUserById(payload.sub);
    if (!user || !user.is_active) {
      return NextResponse.json({ error: 'Account inactive or revoked.' }, { status: 403 });
    }

    const journal = await db.findJournalById(id);
    if (!journal || !journal.full_pdf_path) {
      return NextResponse.json({ error: 'Journal PDF not available.' }, { status: 404 });
    }

    const access = await db.checkJournalAccess(user, journal.id);
    if (!access.hasAccess) {
      return NextResponse.json(
        { error: 'Access to this journal is no longer active.' },
        { status: 403 }
      );
    }

    const pdfBuffer = await getPrivatePdfBuffer(journal.full_pdf_path);
    return new NextResponse(pdfBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/octet-stream',
        'X-Content-Type-Options': 'nosniff',
        'Content-Disposition': 'inline',
        'Cache-Control': 'no-store, no-cache, must-revalidate, private',
        Pragma: 'no-cache',
        Expires: '0',
        'X-Frame-Options': 'SAMEORIGIN',
        'X-Robots-Tag': 'noindex, nofollow, noarchive',
        'Content-Length': String(pdfBuffer.length),
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
