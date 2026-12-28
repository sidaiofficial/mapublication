import { NextResponse } from 'next/server';
import { env, useSupabase, useLiveRazorpay, useResend } from '@/lib/server/env';

export const dynamic = 'force-dynamic';

export async function GET() {
  const fromMatch = String(env.resendFromEmail || '').match(/@([^\s>]+)/);
  return NextResponse.json({
    status: 'ok',
    framework: 'nextjs',
    service: 'Maa Akshara Publications API',
    database: useSupabase ? 'supabase' : 'local-json',
    env_check: {
      supabase_url: Boolean(env.supabaseUrl),
      supabase_service_key: Boolean(env.supabaseServiceRoleKey),
      supabase_anon_key: Boolean(env.supabaseAnonKey),
      resend_api_key: useResend,
      resend_from_domain: fromMatch ? fromMatch[1] : null,
    },
    payments: useLiveRazorpay ? 'razorpay' : env.allowDemoMode ? 'demo-sandbox' : 'unconfigured',
    email: useResend ? 'resend' : 'disabled',
    timestamp: new Date().toISOString(),
  });
}
