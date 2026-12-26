import { db } from '../lib/db.js';
import { verifyAuthToken } from '../lib/security.js';

function extractToken(req) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  if (req.cookies && req.cookies.ma_token) {
    return req.cookies.ma_token;
  }
  return null;
}

export async function optionalAuth(req, _res, next) {
  try {
    const token = extractToken(req);
    if (!token) {
      req.user = null;
      return next();
    }
    const payload = verifyAuthToken(token);
    const user = await db.findUserById(payload.sub);
    req.user = user && user.is_active ? user : null;
  } catch {
    req.user = null;
  }
  next();
}

export async function authenticate(req, res, next) {
  try {
    const token = extractToken(req);
    if (!token) {
      return res.status(401).json({ error: 'Authentication required. Please sign in.' });
    }
    const payload = verifyAuthToken(token);
    const user = await db.findUserById(payload.sub);
    if (!user) {
      return res.status(401).json({ error: 'Account not found.' });
    }
    if (!user.is_active) {
      return res.status(403).json({ error: 'Account is suspended. Please contact support.' });
    }
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired session. Please sign in again.' });
  }
}

export function requireAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required.' });
  }
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Administrator privileges required.' });
  }
  next();
}
