import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/server/db';
import { handleApiError } from '@/lib/server/nextAuth';

const newsletterSchema = z.object({
  email: z.string().trim().email('Valid email address is required').max(160),
});

export async function POST(req) {
  try {
    const body = await req.json();
    const { email } = newsletterSchema.parse(body);
    await db.addNewsletterSubscriber(email);
    return NextResponse.json(
      { ok: true, message: 'Subscribed to journal releases and announcements.' },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
