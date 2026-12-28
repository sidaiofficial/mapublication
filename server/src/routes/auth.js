import { Router } from 'express';
import { z } from 'zod';
import { db } from '../lib/db.js';
import { env } from '../config/env.js';
import { sendWelcomeEmail } from '../lib/email.js';
import {
  hashPassword,
  verifyPassword,
  signAuthToken,
  sanitizeUser,
} from '../lib/security.js';
import { authenticate } from '../middleware/auth.js';
import { validate, asyncHandler } from '../middleware/errorHandler.js';

const router = Router();

const registerSchema = z.object({
  full_name: z.string().trim().min(2, 'Full name is required').max(120),
  email: z.string().trim().email('Valid email address is required').max(160),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(100),
  phone: z.string().trim().max(30).optional().default(''),
  institution: z.string().trim().max(160).optional().default(''),
});

const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

const profileSchema = z.object({
  full_name: z.string().trim().min(2).max(120),
  phone: z.string().trim().max(30).optional().default(''),
  institution: z.string().trim().max(160).optional().default(''),
});

const passwordSchema = z.object({
  current_password: z.string().min(1),
  new_password: z.string().min(8, 'New password must be at least 8 characters').max(100),
});

function setAuthCookie(res, token) {
  res.cookie('ma_token', token, {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: env.isVercel ? 'lax' : env.cookieSecure ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

const handleRegister = asyncHandler(async (req, res) => {
  const { full_name, email, password, phone, institution } = req.validated;
  const existing = await db.findUserByEmail(email);
  if (existing) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }
  const password_hash = await hashPassword(password);
  const user = await db.createUser({
    full_name,
    email,
    password_hash,
    phone,
    institution,
    role: 'user', // Always default to standard user; never accept role from client
  });
  const token = signAuthToken(user);
  setAuthCookie(res, token);

  // Fire-and-forget welcome email via Resend (never blocks or fails signup)
  sendWelcomeEmail(user).catch(() => {});

  res.status(201).json({ token, user: sanitizeUser(user) });
});

router.post('/register', validate(registerSchema), handleRegister);
router.post('/signup', validate(registerSchema), handleRegister);

router.post(
  '/login',
  validate(loginSchema),
  asyncHandler(async (req, res) => {
    const { email, password } = req.validated;
    const user = await db.findUserByEmail(email);
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    if (!user.is_active) {
      return res.status(403).json({ error: 'Your account has been suspended. Please contact support.' });
    }
    const valid = await verifyPassword(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    const token = signAuthToken(user);
    setAuthCookie(res, token);
    res.json({ token, user: sanitizeUser(user) });
  })
);

router.post('/logout', (_req, res) => {
  res.clearCookie('ma_token', { path: '/' });
  res.json({ ok: true });
});

router.get(
  '/me',
  authenticate,
  asyncHandler(async (req, res) => {
    const activeSubscription = await db.getActiveSubscription(req.user.id);
    res.json({ user: sanitizeUser(req.user), active_subscription: activeSubscription });
  })
);

router.patch(
  '/profile',
  authenticate,
  validate(profileSchema),
  asyncHandler(async (req, res) => {
    const updated = await db.updateUser(req.user.id, req.validated);
    res.json({ user: sanitizeUser(updated) });
  })
);

router.post(
  '/change-password',
  authenticate,
  validate(passwordSchema),
  asyncHandler(async (req, res) => {
    const { current_password, new_password } = req.validated;
    const ok = await verifyPassword(current_password, req.user.password_hash);
    if (!ok) {
      return res.status(400).json({ error: 'Current password is incorrect.' });
    }
    const password_hash = await hashPassword(new_password);
    await db.updateUser(req.user.id, { password_hash });
    res.json({ ok: true, message: 'Password updated successfully.' });
  })
);

export default router;
