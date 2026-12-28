import { NextResponse } from 'next/server';
import { db } from '@/lib/server/db';
import { sanitizeJournal } from '@/lib/server/security';
import { getOptionalUser, handleApiError } from '@/lib/server/nextAuth';

export const dynamic = 'force-dynamic';

export async function GET(req, { params }) {
  try {
    const { slug } = await params;
    const user = await getOptionalUser(req);
    const journal = (await db.findJournalBySlug(slug)) || (await db.findJournalById(slug));

    if (!journal || (!journal.is_published && user?.role !== 'admin')) {
      return NextResponse.json({ error: 'Journal not found.' }, { status: 404 });
    }

    db.incrementJournalViews(journal.id).catch(() => {});

    const [categories, toc, access] = await Promise.all([
      db.listCategories(),
      db.getJournalToc(journal.id),
      db.checkJournalAccess(user, journal.id),
    ]);

    return NextResponse.json({
      journal: {
        ...sanitizeJournal(journal, {
          includeAccess: true,
          hasAccess: access.hasAccess,
          accessSource: access.source,
        }),
        category: categories.find((c) => c.id === journal.category_id) || null,
        toc,
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
