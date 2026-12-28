import { NextResponse } from 'next/server';
import { db } from './db.js';
import { env } from './env.js';
import { verifyAuthToken } from './security.js';

export function extractToken(req) {
  const authHeader = req.headers.get('authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  const cookie = req.cookies?.get?.('ma_token');
  return cookie?.value || null;
}

export async function getOptionalUser(req) {
  try {
    const token = extractToken(req);
    if (!token) return null;
    const payload = verifyAuthToken(token);
    const user = await db.findUserById(payload.sub);
    return user && user.is_active ? user : null;
  } catch {
    return null;
  }
}

export async function requireUser(req) {
  const token = extractToken(req);
  if (!token) {
    return {
      user: null,
      error: NextResponse.json(
        { error: 'Authentication required. Please sign in.' },
        { status: 401 }
      ),
    };
  }
  try {
    const payload = verifyAuthToken(token);
    const user = await db.findUserById(payload.sub);
    if (!user) {
      return {
        user: null,
        error: NextResponse.json({ error: 'Account not found.' }, { status: 401 }),
      };
    }
    if (!user.is_active) {
      return {
        user: null,
        error: NextResponse.json(
          { error: 'Account is suspended. Please contact support.' },
          { status: 403 }
        ),
      };
    }
    return { user, error: null };
  } catch {
    return {
      user: null,
      error: NextResponse.json(
        { error: 'Invalid or expired session. Please sign in again.' },
        { status: 401 }
      ),
    };
  }
}

export async function requireAdminUser(req) {
  const auth = await requireUser(req);
  if (auth.error) return auth;
  if (auth.user.role !== 'admin') {
    return {
      user: null,
      error: NextResponse.json(
        { error: 'Administrator privileges required.' },
        { status: 403 }
      ),
    };
  }
  return auth;
}

export function setAuthCookie(res, token) {
  res.cookies.set('ma_token', token, {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60,
    path: '/',
  });
}

export function getRequestOrigin(req) {
  const origin = req.headers.get('origin');
  if (origin) return origin.replace(/\/+$/, '');
  const host = req.headers.get('x-forwarded-host') || req.headers.get('host');
  const proto = req.headers.get('x-forwarded-proto') || (env.cookieSecure ? 'https' : 'http');
  if (host) return `${proto}://${host}`;
  return env.clientUrl.split(',')[0].trim().replace(/\/+$/, '');
}

export function handleApiError(err) {
  if (err?.name === 'ZodError') {
    return NextResponse.json(
      {
        error: 'Validation failed',
        details: err.errors.map((e) => ({ path: e.path.join('.'), message: e.message })),
      },
      { status: 400 }
    );
  }
  const status = err?.status || err?.statusCode || 500;
  console.error('[Next API Error]', err?.message || err);
  return NextResponse.json(
    {
      error: status >= 500 && env.isProd ? 'Internal server error' : err?.message || 'Something went wrong',
    },
    { status }
  );
}
