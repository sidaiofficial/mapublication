import { Router } from 'express';
import { z } from 'zod';
import { db } from '../lib/db.js';
import { env, useSupabase } from '../config/env.js';
import { supabaseAdmin, supabasePublic } from '../lib/supabase.js';
import { sendConfirmationEmail, sendWelcomeEmail } from '../lib/email.js';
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

const resendSchema = z.object({
  email: z.string().trim().email('Valid email is required'),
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

function getRequestOrigin(req) {
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  const proto = req.headers['x-forwarded-proto'] || (env.cookieSecure ? 'https' : 'http');
  if (req.headers.origin) return req.headers.origin.replace(/\/+$/, '');
  if (host) return `${proto}://${host}`;
  return env.clientUrl.split(',')[0].trim().replace(/\/+$/, '');
}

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
  const normalizedEmail = email.toLowerCase().trim();
  const redirectTo = `${getRequestOrigin(req)}/login?verified=true`;

  const existing = await db.findUserByEmail(normalizedEmail);
  if (existing) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }

  const password_hash = await hashPassword(password);
  let user = null;
  let emailResult = { sent: false, skipped: true };

  if (useSupabase && supabaseAdmin) {
    // 1. Create the user in Supabase Auth (auth.users) AND generate official confirmation link.
    //    Our on_auth_user_created trigger automatically creates the matching public.profiles row.
    const { data: linkData, error: linkErr } = await supabaseAdmin.auth.admin.generateLink({
      type: 'signup',
      email: normalizedEmail,
      password,
      options: {
        data: { full_name, phone, institution },
        redirectTo,
      },
    });

    if (linkErr) {
      if (/already/i.test(linkErr.message)) {
        return res.status(409).json({ error: 'An account with this email already exists in Supabase Auth.' });
      }
      throw new Error(`Supabase Auth signup failed: ${linkErr.message}`);
    }

    const authUser = linkData?.user;
    const confirmUrl = linkData?.properties?.action_link;

    // 2. Ensure public.profiles row exists and store password_hash + details
    let profile = authUser ? await db.findUserById(authUser.id) : null;
    if (profile) {
      user = await db.updateUser(profile.id, {
        auth_user_id: authUser.id,
        full_name,
        email: normalizedEmail,
        phone,
        institution,
        password_hash,
      });
    } else if (authUser) {
      const { data: inserted, error: insErr } = await supabaseAdmin
        .from('profiles')
        .upsert(
          {
            id: authUser.id,
            auth_user_id: authUser.id,
            full_name,
            email: normalizedEmail,
            phone,
            institution,
            password_hash,
            role: 'user',
            is_active: true,
          },
          { onConflict: 'id' }
        )
        .select()
        .single();
      if (insErr) throw insErr;
      user = inserted;
    } else {
      user = await db.createUser({
        full_name,
        email: normalizedEmail,
        password_hash,
        phone,
        institution,
        role: 'user',
      });
    }

    // 3. Send real confirmation email via Resend
    if (confirmUrl) {
      emailResult = await sendConfirmationEmail({ user, confirmUrl });
    } else {
      emailResult = await sendWelcomeEmail(user);
    }
  } else {
    user = await db.createUser({
      full_name,
      email: normalizedEmail,
      password_hash,
      phone,
      institution,
      role: 'user',
    });
    emailResult = await sendWelcomeEmail(user);
  }

  const token = signAuthToken(user);
  setAuthCookie(res, token);

  res.status(201).json({
    token,
    user: sanitizeUser(user),
    email_sent: Boolean(emailResult?.sent),
    email_error: emailResult?.sent ? null : emailResult?.error || emailResult?.reason || null,
    message: emailResult?.sent
      ? `Account created! Confirmation email sent to ${user.email}.`
      : 'Account created successfully in Supabase.',
  });
});

router.post('/register', validate(registerSchema), handleRegister);
router.post('/signup', validate(registerSchema), handleRegister);

router.post(
  '/resend-confirmation',
  validate(resendSchema),
  asyncHandler(async (req, res) => {
    const normalizedEmail = req.validated.email.toLowerCase().trim();
    const redirectTo = `${getRequestOrigin(req)}/login?verified=true`;

    if (!useSupabase || !supabaseAdmin) {
      return res.status(400).json({ error: 'Email confirmation requires Supabase Auth.' });
    }

    const profile = await db.findUserByEmail(normalizedEmail);
    if (!profile) {
      return res.json({
        ok: true,
        email_sent: false,
        message: 'If an account exists with this email, a confirmation link has been sent.',
      });
    }

    // Try Supabase public resend first if SMTP is configured; otherwise send via Resend API
    let confirmUrl = null;
    const { data: linkData } = await supabaseAdmin.auth.admin.generateLink({
      type: 'magiclink',
      email: normalizedEmail,
      options: { redirectTo },
    });
    confirmUrl = linkData?.properties?.action_link || null;

    if (!confirmUrl && supabasePublic) {
      const { error: rErr } = await supabasePublic.auth.resend({
        type: 'signup',
        email: normalizedEmail,
        options: { emailRedirectTo: redirectTo },
      });
      if (rErr) return res.status(502).json({ error: rErr.message });
      return res.json({
        ok: true,
        email_sent: true,
        message: `Confirmation email resent to ${normalizedEmail}.`,
      });
    }

    if (!confirmUrl) {
      return res.status(502).json({ error: 'Could not generate verification link.' });
    }

    const result = await sendConfirmationEmail({ user: profile, confirmUrl });
    if (!result.sent) {
      return res.status(502).json({
        error: result.error || 'Resend rejected the email. Check domain verification in Resend.',
      });
    }
    res.json({
      ok: true,
      email_sent: true,
      message: `Confirmation email sent to ${normalizedEmail}.`,
    });
  })
);

router.post(
  '/login',
  validate(loginSchema),
  asyncHandler(async (req, res) => {
    const { email, password } = req.validated;
    const normalizedEmail = email.toLowerCase().trim();
    let user = await db.findUserByEmail(normalizedEmail);

    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    if (!user.is_active) {
      return res.status(403).json({ error: 'Your account has been suspended. Please contact support.' });
    }

    let valid = await verifyPassword(password, user.password_hash);
    if (!valid && useSupabase && supabasePublic) {
      // Allow users created directly in Supabase Dashboard Auth to sign in cleanly
      const { data, error } = await supabasePublic.auth.signInWithPassword({
        email: normalizedEmail,
        password,
      });
      if (!error && data?.user) {
        valid = true;
      }
    }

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
