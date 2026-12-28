import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/server/db';
import { handleApiError } from '@/lib/server/nextAuth';

const contactSchema = z.object({
  name: z.string().trim().min(2, 'Name is required').max(120),
  email: z.string().trim().email('Valid email is required').max(160),
  subject: z.string().trim().min(3, 'Subject is required').max(180),
  message: z.string().trim().min(10, 'Message must be at least 10 characters').max(3000),
});

export async function POST(req) {
  try {
    const body = await req.json();
    const validated = contactSchema.parse(body);
    const message = await db.createContactMessage(validated);
    return NextResponse.json(
      {
        ok: true,
        id: message.id,
        message: 'Thank you for contacting Maa Akshara Publications. Our editorial desk will respond shortly.',
      },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
