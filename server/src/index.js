import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { env, PROJECT_ROOT, useSupabase, useLiveRazorpay, useResend } from './config/env.js';
import { db } from './lib/db.js';
import { resolveLocalPublicAsset } from './lib/storage.js';
import { errorHandler } from './middleware/errorHandler.js';

import authRoutes from './routes/auth.js';
import journalRoutes from './routes/journals.js';
import paymentRoutes from './routes/payments.js';
import readerRoutes from './routes/reader.js';
import dashboardRoutes from './routes/dashboard.js';
import adminRoutes from './routes/admin.js';

const app = express();

// Trust proxy when hosted behind Render/Railway/Vercel/Nginx
if (env.isProd || env.isVercel) {
  app.set('trust proxy', 1);
}

// Security headers
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: false, // Controlled cleanly for Vite/PDF.js canvas workers & Razorpay checkout
  })
);

// CORS — allows configured origins + same-origin Vercel production/preview URLs
const allowedOrigins = env.clientUrl
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use((req, res, next) => {
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  const proto = req.headers['x-forwarded-proto'] || 'https';
  const sameOrigin = host ? `${proto}://${host}` : '';
  return cors({
    origin(origin, cb) {
      if (!origin) return cb(null, true);
      if (origin === sameOrigin) return cb(null, true);
      if (allowedOrigins.includes(origin) || !env.isProd) return cb(null, true);
      if (env.isVercel && origin.endsWith('.vercel.app')) return cb(null, true);
      return cb(new Error('CORS origin not allowed'));
    },
    credentials: true,
    exposedHeaders: ['Content-Length'],
  })(req, res, next);
});

// Capture rawBody specifically for Razorpay webhook signature verification
app.use(
  express.json({
    limit: '2mb',
    verify: (req, _res, buf) => {
      if (req.originalUrl === '/api/payments/webhook') {
        req.rawBody = buf;
      }
    },
  })
);
app.use(express.urlencoded({ extended: true, limit: '2mb' }));
app.use(cookieParser());

// Rate limits
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 400,
  standardHeaders: true,
  legacyHeaders: false,
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: { error: 'Too many authentication attempts. Please try again shortly.' },
});

const paymentLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  message: { error: 'Too many payment requests. Please wait a moment.' },
});

app.use('/api', apiLimiter);

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'Maa Akshara Publications API',
    database: useSupabase ? 'supabase' : 'local-json',
    payments: useLiveRazorpay ? 'razorpay' : env.allowDemoMode ? 'demo-sandbox' : 'unconfigured',
    email: useResend ? 'resend' : 'disabled',
    timestamp: new Date().toISOString(),
  });
});

// Serve ONLY public uploaded cover/preview assets (never private PDFs!)
app.get('/api/assets/:folder(covers|previews)/:filename', (req, res) => {
  const filePath = resolveLocalPublicAsset(req.params.folder, req.params.filename);
  if (!filePath) return res.status(404).json({ error: 'Asset not found.' });
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'public, max-age=86400');
  res.sendFile(filePath);
});

// Mount API routes
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api', journalRoutes);
app.use('/api/payments', paymentLimiter, paymentRoutes);
app.use('/api/reader', readerRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/admin', adminRoutes);

// Serve built React app in standalone production (Render/Docker/local)
// On Vercel, CDN serves client/dist directly so Express skips static serving.
const clientDist = path.join(PROJECT_ROOT, 'client', 'dist');
if (!env.isVercel && fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (req, res) => {
    if (req.path.startsWith('/api/')) {
      return res.status(404).json({ error: 'API route not found' });
    }
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

// 404 fallback for unknown API routes
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

app.use(errorHandler);

async function start() {
  await db.init();
  app.listen(env.port, () => {
    console.log(
      `\n[Maa Akshara Server] Running on http://localhost:${env.port}\n` +
        `  • Database : ${useSupabase ? 'Supabase PostgreSQL' : 'Local persistent JSON store'}\n` +
        `  • Payments : ${useLiveRazorpay ? 'Razorpay Live/Test' : env.allowDemoMode ? 'Sandbox Demo Checkout' : 'Unconfigured'}\n` +
        `  • Email    : ${useResend ? 'Resend API' : 'Disabled'}\n` +
        `  • CORS     : ${env.clientUrl}\n`
    );
  });
}

const isMainModule =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (!env.isVercel && isMainModule) {
  start().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}

export { app };
export default app;
