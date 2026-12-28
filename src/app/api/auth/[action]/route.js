import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/server/db';
import { useSupabase } from '@/lib/server/env';
import { supabaseAdmin, supabasePublic } from '@/lib/server/supabase';
import { sendConfirmationEmail, sendWelcomeEmail } from '@/lib/server/email';
import {
  hashPassword,
  verifyPassword,
  signAuthToken,
  sanitizeUser,
} from '@/lib/server/security';
import {
  requireUser,
  setAuthCookie,
  getRequestOrigin,
  handleApiError,
} from '@/lib/server/nextAuth';

export const dynamic = 'force-dynamic';

const registerSchema = z.object({
  full_name: z.string().trim().min(2, 'Full name is required').max(120),
  email: z.string().trim().email('Valid email address is required').max(160),
  password: z.string().min(8, 'Password must be at least 8 characters').max(100),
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

export async function GET(req, { params }) {
  try {
    const { action } = await params;
    if (action !== 'me') {
      return NextResponse.json({ error: 'API endpoint not found.' }, { status: 404 });
    }
    const { user, error } = await requireUser(req);
    if (error) return error;
    const activeSubscription = await db.getActiveSubscription(user.id);
    return NextResponse.json({
      user: sanitizeUser(user),
      active_subscription: activeSubscription,
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(req, { params }) {
  try {
    const { action } = await params;
    if (action !== 'profile') {
      return NextResponse.json({ error: 'API endpoint not found.' }, { status: 404 });
    }
    const { user, error } = await requireUser(req);
    if (error) return error;
    const validated = profileSchema.parse(await req.json());
    const updated = await db.updateUser(user.id, validated);
    return NextResponse.json({ user: sanitizeUser(updated) });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req, { params }) {
  try {
    const { action } = await params;

    if (action === 'logout') {
      const res = NextResponse.json({ ok: true });
      res.cookies.delete('ma_token');
      return res;
    }

    if (action === 'register' || action === 'signup') {
      if (process.env.VERCEL && !useSupabase) {
        return NextResponse.json(
          {
            error:
              'Database is not connected on Vercel: SUPABASE_SERVICE_ROLE_KEY is missing in Project Settings → Environment Variables.',
          },
          { status: 503 }
        );
      }
      const { full_name, email, password, phone, institution } = registerSchema.parse(
        await req.json()
      );
      const normalizedEmail = email.toLowerCase().trim();
      const redirectTo = `${getRequestOrigin(req)}/login?verified=true`;

      const existing = await db.findUserByEmail(normalizedEmail);
      if (existing) {
        return NextResponse.json(
          { error: 'An account with this email already exists.' },
          { status: 409 }
        );
      }

      const password_hash = await hashPassword(password);
      let user = null;
      let emailResult = { sent: false, skipped: true };

      if (useSupabase && supabaseAdmin) {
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
            return NextResponse.json(
              { error: 'An account with this email already exists in Supabase Auth.' },
              { status: 409 }
            );
          }
          throw new Error(`Supabase Auth signup failed: ${linkErr.message}`);
        }

        const authUser = linkData?.user;
        const confirmUrl = linkData?.properties?.action_link;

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

        emailResult = confirmUrl
          ? await sendConfirmationEmail({ user, confirmUrl })
          : await sendWelcomeEmail(user);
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

      // Require email confirmation when Supabase Auth is active — do NOT auto-login!
      if (useSupabase && supabaseAdmin) {
        return NextResponse.json(
          {
            ok: true,
            requires_confirmation: true,
            email: user.email,
            user: sanitizeUser(user),
            email_sent: Boolean(emailResult?.sent),
            email_error: emailResult?.sent ? null : emailResult?.error || emailResult?.reason || null,
            message: emailResult?.sent
              ? `Account created! Please click the confirmation link sent to ${user.email} before signing in.`
              : `Account created in Supabase, but the confirmation email could not be sent yet.`,
          },
          { status: 201 }
        );
      }

      const token = signAuthToken(user);
      const res = NextResponse.json(
        {
          token,
          requires_confirmation: false,
          user: sanitizeUser(user),
          email_sent: Boolean(emailResult?.sent),
          email_error: emailResult?.sent ? null : emailResult?.error || emailResult?.reason || null,
          message: 'Account created locally (Supabase service key not configured).',
        },
        { status: 201 }
      );
      setAuthCookie(res, token);
      return res;
    }

    if (action === 'resend-confirmation') {
      const normalizedEmail = resendSchema.parse(await req.json()).email.toLowerCase().trim();
      const redirectTo = `${getRequestOrigin(req)}/login?verified=true`;
      if (!useSupabase || !supabaseAdmin) {
        return NextResponse.json({ error: 'Email confirmation requires Supabase Auth.' }, { status: 400 });
      }
      const profile = await db.findUserByEmail(normalizedEmail);
      if (!profile) {
        return NextResponse.json({
          ok: true,
          email_sent: false,
          message: 'If an account exists with this email, a confirmation link has been sent.',
        });
      }
      const { data: linkData } = await supabaseAdmin.auth.admin.generateLink({
        type: 'magiclink',
        email: normalizedEmail,
        options: { redirectTo },
      });
      const confirmUrl = linkData?.properties?.action_link;
      if (!confirmUrl) {
        return NextResponse.json({ error: 'Could not generate verification link.' }, { status: 502 });
      }
      const result = await sendConfirmationEmail({ user: profile, confirmUrl });
      if (!result.sent) {
        return NextResponse.json(
          { error: result.error || 'Resend rejected the email. Check domain verification.' },
          { status: 502 }
        );
      }
      return NextResponse.json({
        ok: true,
        email_sent: true,
        message: `Confirmation email sent to ${normalizedEmail}.`,
      });
    }

    if (action === 'login') {
      const { email, password } = loginSchema.parse(await req.json());
      const normalizedEmail = email.toLowerCase().trim();
      const user = await db.findUserByEmail(normalizedEmail);
      if (!user) {
        return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
      }
      if (!user.is_active) {
        return NextResponse.json(
          { error: 'Your account has been suspended. Please contact support.' },
          { status: 403 }
        );
      }
      let valid = await verifyPassword(password, user.password_hash);
      if (!valid && useSupabase && supabasePublic) {
        const { data, error } = await supabasePublic.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });
        if (!error && data?.user) valid = true;
      }
      if (!valid) {
        return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
      }

      // Block sign-in until email address is confirmed in Supabase Auth
      if (useSupabase && supabaseAdmin && (user.auth_user_id || user.id)) {
        const { data: authData } = await supabaseAdmin.auth.admin.getUserById(
          user.auth_user_id || user.id
        );
        if (authData?.user && !authData.user.email_confirmed_at) {
          return NextResponse.json(
            {
              error: 'Please confirm your email address before signing in. Check your inbox or click Resend Confirmation Email.',
              needs_confirmation: true,
              email: user.email,
            },
            { status: 403 }
          );
        }
      }

      const token = signAuthToken(user);
      const res = NextResponse.json({ token, user: sanitizeUser(user) });
      setAuthCookie(res, token);
      return res;
    }

    if (action === 'change-password') {
      const { user, error } = await requireUser(req);
      if (error) return error;
      const { current_password, new_password } = passwordSchema.parse(await req.json());
      const ok = await verifyPassword(current_password, user.password_hash);
      if (!ok) {
        return NextResponse.json({ error: 'Current password is incorrect.' }, { status: 400 });
      }
      const password_hash = await hashPassword(new_password);
      await db.updateUser(user.id, { password_hash });
      return NextResponse.json({ ok: true, message: 'Password updated successfully.' });
    }

    return NextResponse.json({ error: 'API endpoint not found.' }, { status: 404 });
  } catch (err) {
    return handleApiError(err);
  }
}
