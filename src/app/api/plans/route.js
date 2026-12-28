import { NextResponse } from 'next/server';
import { db } from '@/lib/server/db';
import { handleApiError } from '@/lib/server/nextAuth';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const plans = await db.listSubscriptionPlans({ includeInactive: false });
    return NextResponse.json({ plans });
  } catch (err) {
    return handleApiError(err);
  }
}
