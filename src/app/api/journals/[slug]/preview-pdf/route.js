import { NextResponse } from 'next/server';
import { db } from '@/lib/server/db';
import { getPrivatePdfBuffer } from '@/lib/server/storage';
import { handleApiError } from '@/lib/server/nextAuth';

export const dynamic = 'force-dynamic';

export async function GET(_req, { params }) {
  try {
    const { slug } = await params;
    const journal = (await db.findJournalBySlug(slug)) || (await db.findJournalById(slug));
    if (!journal || !journal.is_published || !journal.preview_pdf_path) {
      return NextResponse.json(
        { error: 'No separate preview PDF available for this journal.' },
        { status: 404 }
      );
    }
    const buf = await getPrivatePdfBuffer(journal.preview_pdf_path);
    return new NextResponse(buf, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': 'inline',
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'public, max-age=300',
        'Content-Length': String(buf.length),
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
