import { NextResponse } from 'next/server';
import { db } from '@/lib/server/db';
import { handleApiError } from '@/lib/server/nextAuth';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const [categories, journals] = await Promise.all([
      db.listCategories(),
      db.listJournals({ includeUnpublished: false }),
    ]);
    const counts = new Map();
    for (const j of journals) {
      if (j.category_id) counts.set(j.category_id, (counts.get(j.category_id) || 0) + 1);
    }
    return NextResponse.json({
      categories: categories.map((c) => ({
        ...c,
        journal_count: counts.get(c.id) || 0,
      })),
    });
  } catch (err) {
    return handleApiError(err);
  }
}
