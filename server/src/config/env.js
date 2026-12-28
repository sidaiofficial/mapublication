import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const SERVER_ROOT = path.resolve(__dirname, '../..');
export const PROJECT_ROOT = path.resolve(SERVER_ROOT, '..');

dotenv.config({ path: path.join(SERVER_ROOT, '.env') });

const isProd = process.env.NODE_ENV === 'production';
const isVercel = Boolean(process.env.VERCEL);

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd,
  isVercel,
  port: Number(process.env.PORT || 5000),
  clientUrl:
    process.env.CLIENT_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : 'http://localhost:5173'),
  allowDemoMode: process.env.ALLOW_DEMO_MODE !== 'false',

  jwtSecret:
    process.env.JWT_SECRET ||
    (isProd && !isVercel ? '' : process.env.JWT_SECRET || 'dev-only-insecure-jwt-secret-replace-me'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  readerTokenSecret:
    process.env.READER_TOKEN_SECRET ||
    (isProd && !isVercel
      ? ''
      : process.env.READER_TOKEN_SECRET || 'dev-only-insecure-reader-secret-replace-me'),
  readerTokenTtlSeconds: Number(process.env.READER_TOKEN_TTL_SECONDS || 300),
  cookieSecure: process.env.COOKIE_SECURE === 'true' || isProd || isVercel,

  defaultAdminEmail: process.env.DEFAULT_ADMIN_EMAIL || 'maaaksharapublication@gmail.com',
  defaultAdminPassword: process.env.DEFAULT_ADMIN_PASSWORD || 'MaaAkshara@2026',

  supabaseUrl: process.env.SUPABASE_URL || '',
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
  supabaseAnonKey: process.env.SUPABASE_ANON_KEY || '',
  privatePdfBucket: process.env.SUPABASE_PRIVATE_PDF_BUCKET || 'journal-pdfs',
  publicAssetBucket: process.env.SUPABASE_PUBLIC_ASSET_BUCKET || 'journal-assets',

  razorpayKeyId: process.env.RAZORPAY_KEY_ID || '',
  razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET || '',
  razorpayWebhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET || '',

  resendApiKey: process.env.RESEND_API_KEY || '',
  resendFromEmail:
    process.env.RESEND_FROM_EMAIL || 'Maa Akshara Publications <onboarding@resend.dev>',
  mailFrom: process.env.MAIL_FROM || 'editorial@maaakshara.in',
};

export const useSupabase = Boolean(env.supabaseUrl && env.supabaseServiceRoleKey);
export const useLiveRazorpay = Boolean(env.razorpayKeyId && env.razorpayKeySecret);
export const useResend = Boolean(env.resendApiKey);

if (isProd && !isVercel && (!env.jwtSecret || !env.readerTokenSecret)) {
  throw new Error('JWT_SECRET and READER_TOKEN_SECRET must be set in production.');
}

const STORAGE_BASE = isVercel ? '/tmp/maa-akshara-storage' : path.join(SERVER_ROOT, 'storage');
export const STORAGE_PATHS = {
  privatePdfs: path.join(STORAGE_BASE, 'private'),
  previews: path.join(STORAGE_BASE, 'previews'),
  covers: path.join(STORAGE_BASE, 'covers'),
  dataFile: isVercel ? '/tmp/maa-akshara-db.json' : path.join(SERVER_ROOT, 'data', 'db.json'),
};
