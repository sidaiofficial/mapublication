import { NextResponse } from 'next/server';
import { env, useSupabase, useLiveRazorpay, useResend } from '@/lib/server/env';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json({
    status: 'ok',
    framework: 'nextjs',
    service: 'Maa Akshara Publications API',
    database: useSupabase ? 'supabase' : 'local-json',
    payments: useLiveRazorpay ? 'razorpay' : env.allowDemoMode ? 'demo-sandbox' : 'unconfigured',
    email: useResend ? 'resend' : 'disabled',
    timestamp: new Date().toISOString(),
  });
}
