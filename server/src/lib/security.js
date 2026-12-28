import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';

export async function hashPassword(plain) {
  return bcrypt.hash(plain, 12);
}

export async function verifyPassword(plain, hash) {
  if (!hash) return false;
  return bcrypt.compare(plain, hash);
}

export function signAuthToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      role: user.role,
      name: user.full_name,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

export function verifyAuthToken(token) {
  return jwt.verify(token, env.jwtSecret);
}

export function signReaderToken({ userId, journalId, email, fullName }) {
  return jwt.sign(
    {
      typ: 'reader',
      sub: userId,
      jid: journalId,
      email,
      name: fullName,
      jti: crypto.randomUUID(),
    },
    env.readerTokenSecret,
    { expiresIn: env.readerTokenTtlSeconds }
  );
}

export function verifyReaderToken(token) {
  const payload = jwt.verify(token, env.readerTokenSecret);
  if (payload.typ !== 'reader') {
    throw new Error('Invalid reader token type');
  }
  return payload;
}

export function verifyRazorpaySignature({ orderId, paymentId, signature, secret }) {
  if (!orderId || !paymentId || !signature || !secret) return false;
  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(String(signature), 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function verifyWebhookSignature(rawBody, signature, secret) {
  if (!rawBody || !signature || !secret) return false;
  const expected = crypto
    .createHmac('sha256', secret)
    .update(rawBody)
    .digest('hex');
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(String(signature), 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function signDemoSignature(orderId, paymentId) {
  return crypto
    .createHmac('sha256', env.jwtSecret)
    .update(`demo|${orderId}|${paymentId}`)
    .digest('hex');
}

export function isUuid(value) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    String(value || '')
  );
}

export function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 90)
    .replace(/-+$/g, '');
}

export function sanitizeFilename(name, fallback = 'file') {
  const base = String(name || fallback)
    .toLowerCase()
    .replace(/[^a-z0-9.-]/g, '-')
    .replace(/-+/g, '-');
  return `${Date.now()}-${crypto.randomBytes(4).toString('hex')}-${base}`;
}

export function sanitizeUser(user) {
  if (!user) return null;
  const { password_hash, ...safe } = user;
  return safe;
}

export function sanitizeJournal(journal, { includeAccess = false, hasAccess = false, accessSource = null } = {}) {
  if (!journal) return null;
  const { full_pdf_path, preview_pdf_path, ...safe } = journal;
  return {
    ...safe,
    has_pdf: Boolean(full_pdf_path),
    has_preview_pdf: Boolean(preview_pdf_path),
    ...(includeAccess ? { has_access: hasAccess, access_source: accessSource } : {}),
  };
}

export function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}
