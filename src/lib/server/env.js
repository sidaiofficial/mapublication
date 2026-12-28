import path from 'node:path';

const isProd = process.env.NODE_ENV === 'production';
const isVercel = Boolean(process.env.VERCEL);
const SERVER_STORAGE_BASE = isVercel
  ? '/tmp/maa-akshara-storage'
  : path.join(process.cwd(), 'server', 'storage');

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd,
  isVercel,
  clientUrl:
    process.env.CLIENT_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : 'http://localhost:3000'),
  allowDemoMode: process.env.ALLOW_DEMO_MODE !== 'false',

  jwtSecret:
    process.env.JWT_SECRET || 'dev-only-insecure-jwt-secret-replace-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  readerTokenSecret:
    process.env.READER_TOKEN_SECRET || 'dev-only-insecure-reader-secret-replace-me',
  readerTokenTtlSeconds: Number(process.env.READER_TOKEN_TTL_SECONDS || 300),
  cookieSecure: process.env.COOKIE_SECURE === 'true' || isProd || isVercel,

  defaultAdminEmail: process.env.DEFAULT_ADMIN_EMAIL || 'maaaksharapublication@gmail.com',
  defaultAdminPassword: process.env.DEFAULT_ADMIN_PASSWORD || 'MaaAkshara@2026',

  supabaseUrl: process.env.SUPABASE_URL || '',
  supabaseServiceRoleKey:
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || '',
  supabaseAnonKey:
    process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_PUBLISHABLE_KEY || '',
  privatePdfBucket: process.env.SUPABASE_PRIVATE_PDF_BUCKET || 'journal-pdfs',
  publicAssetBucket: process.env.SUPABASE_PUBLIC_ASSET_BUCKET || 'journal-assets',

  razorpayKeyId: process.env.RAZORPAY_KEY_ID || '',
  razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET || '',
  razorpayWebhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET || '',

  resendApiKey: process.env.RESEND_API_KEY || '',
  resendFromEmail:
    process.env.RESEND_FROM_EMAIL || 'Maa Akshara Publications <onboarding@resend.dev>',
  mailFrom: process.env.MAIL_FROM || 'editorial@mapublication.in',
};

export const useSupabase = Boolean(env.supabaseUrl && env.supabaseServiceRoleKey);
export const useLiveRazorpay = Boolean(env.razorpayKeyId && env.razorpayKeySecret);
export const useResend = Boolean(env.resendApiKey);

export const STORAGE_PATHS = {
  privatePdfs: path.join(SERVER_STORAGE_BASE, 'private'),
  previews: path.join(SERVER_STORAGE_BASE, 'previews'),
  covers: path.join(SERVER_STORAGE_BASE, 'covers'),
  dataFile: isVercel
    ? '/tmp/maa-akshara-db.json'
    : path.join(process.cwd(), 'server', 'data', 'db.json'),
};
