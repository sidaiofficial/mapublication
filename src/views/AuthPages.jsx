'use client';

import { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from '@/lib/nextRouterCompat';
import { Lock, Mail, User, Phone, Building2, Loader2, ShieldCheck, CheckCircle2, AlertTriangle } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../components/Toast.jsx';
import { apiRequest } from '../lib/api.js';

export function LoginPage() {
  const { login } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const verified = searchParams.get('verified') === 'true';
  const redirectTo = location.state?.from || '';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [unconfirmedEmail, setUnconfirmedEmail] = useState('');
  const [resending, setResending] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setUnconfirmedEmail('');
    try {
      const user = await login(email, password);
      notify(`Welcome back, ${user.full_name}!`, 'success');
      if (redirectTo) navigate(redirectTo, { replace: true });
      else if (user.role === 'admin') navigate('/admin', { replace: true });
      else navigate('/dashboard', { replace: true });
    } catch (err) {
      if (err.data?.needs_confirmation) {
        setUnconfirmedEmail(err.data.email || email);
      }
      notify(err.message || 'Sign in failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleResendFromLogin = async () => {
    if (!unconfirmedEmail) return;
    setResending(true);
    try {
      const res = await apiRequest('/auth/resend-confirmation', {
        method: 'POST',
        body: { email: unconfirmedEmail },
      });
      notify(res.message || 'Confirmation email resent.', 'success');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md items-center px-4 py-12">
      <div className="card-editorial w-full p-7 sm:p-8">
        <div className="text-center mb-6">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-gold text-navy font-devanagari text-2xl font-bold">
            अ
          </div>
          <h1 className="font-serif text-3xl font-bold text-navy dark:text-white">Sign In</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Access your purchased journals and reading library
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {verified && (
            <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800 dark:border-emerald-800/50 dark:bg-emerald-950/30 dark:text-emerald-200">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 mt-0.5" />
              <span>Email verified! Please sign in to access your account.</span>
            </div>
          )}
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Email Address
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="input-field pl-11"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="input-field pl-11"
              />
            </div>
          </div>

          <button type="submit" disabled={busy} className="btn-gold w-full py-3">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Sign In
          </button>

          {unconfirmedEmail && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-800/50 dark:bg-amber-950/30 dark:text-amber-200 space-y-2">
              <p className="flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>
                  Your email (<strong>{unconfirmedEmail}</strong>) is not confirmed yet. Click the
                  link in your inbox before signing in.
                </span>
              </p>
              <button
                type="button"
                onClick={handleResendFromLogin}
                disabled={resending}
                className="btn-outline w-full py-1.5 text-xs"
              >
                {resending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                Resend Confirmation Email
              </button>
            </div>
          )}
        </form>

        <div className="mt-5 rounded-xl border border-gold/30 bg-paper p-3 text-xs text-slate-600 dark:border-[#24325a] dark:bg-[#0d162c] dark:text-slate-300 flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 shrink-0 text-gold" />
          <span>Protected by encrypted sessions and role-based access control.</span>
        </div>

        <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
          New to Maa Akshara?{' '}
          <Link to="/register" className="font-semibold text-royal hover:text-gold dark:text-gold">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const { register } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    institution: '',
    password: '',
    confirm_password: '',
  });
  const [busy, setBusy] = useState(false);
  const [signupResult, setSignupResult] = useState(null);
  const [resending, setResending] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirm_password) {
      notify('Passwords do not match.', 'error');
      return;
    }
    setBusy(true);
    try {
      const res = await register({
        full_name: form.full_name,
        email: form.email,
        phone: form.phone,
        institution: form.institution,
        password: form.password,
      });
      setSignupResult(res);
      if (res.email_sent) {
        notify(`Confirmation email sent to ${res.user.email}.`, 'success');
      } else {
        notify('Account created in Supabase!', 'success');
      }
    } catch (err) {
      notify(err.message || 'Registration failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleResend = async () => {
    if (!signupResult?.user?.email) return;
    setResending(true);
    try {
      const res = await apiRequest('/auth/resend-confirmation', {
        method: 'POST',
        body: { email: signupResult.user.email },
      });
      setSignupResult((prev) => ({ ...prev, email_sent: true, email_error: null }));
      notify(res.message || 'Confirmation email resent.', 'success');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setResending(false);
    }
  };

  if (signupResult) {
    return (
      <div className="mx-auto flex min-h-[75vh] max-w-lg items-center px-4 py-12">
        <div className="card-editorial w-full p-7 sm:p-8 text-center space-y-4">
          <div className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full ${signupResult.email_sent ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
            {signupResult.email_sent ? <CheckCircle2 className="h-7 w-7" /> : <AlertTriangle className="h-7 w-7" />}
          </div>
          <h1 className="font-serif text-3xl font-bold text-navy dark:text-white">
            {signupResult.requires_confirmation ? 'Verify Your Email' : 'Account Created'}
          </h1>
          {signupResult.email_sent ? (
            <p className="text-sm text-slate-600 dark:text-slate-300">
              We sent a confirmation link to <strong>{signupResult.user.email}</strong>. Click the
              link in your inbox (or spam folder) to verify your account before signing in.
            </p>
          ) : (
            <p className="text-sm text-amber-800 dark:text-amber-200">
              Your account (<strong>{signupResult.user.email}</strong>) was created, but
              Resend could not send the confirmation email yet:{' '}
              <span className="font-medium">{signupResult.email_error || 'Verify your sending domain in Resend.'}</span>
            </p>
          )}
          <div className="flex flex-col gap-2.5 pt-2">
            {signupResult.requires_confirmation ? (
              <button onClick={() => navigate('/login', { replace: true })} className="btn-gold w-full py-3">
                Go to Sign In
              </button>
            ) : (
              <button onClick={() => navigate('/dashboard', { replace: true })} className="btn-gold w-full py-3">
                Go to My Dashboard
              </button>
            )}
            <button onClick={handleResend} disabled={resending} className="btn-outline w-full py-2.5">
              {resending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Resend Confirmation Email
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-lg items-center px-4 py-12">
      <div className="card-editorial w-full p-7 sm:p-8">
        <div className="text-center mb-6">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-gold text-navy font-devanagari text-2xl font-bold">
            अ
          </div>
          <h1 className="font-serif text-3xl font-bold text-navy dark:text-white">
            Create Reader Account
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Unlock full research journals and manage your reading library
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Full Name
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                required
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                placeholder="Dr. / Prof. / Your full name"
                className="input-field pl-11"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="you@university.edu"
                  className="input-field pl-11"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                Phone (Optional)
              </label>
              <div className="relative">
                <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+91 98765 43210"
                  className="input-field pl-11"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              University / Institution (Optional)
            </label>
            <div className="relative">
              <Building2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={form.institution}
                onChange={(e) => setForm({ ...form, institution: e.target.value })}
                placeholder="Department or college name"
                className="input-field pl-11"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                Password
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Min 8 characters"
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                Confirm Password
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={form.confirm_password}
                onChange={(e) => setForm({ ...form, confirm_password: e.target.value })}
                placeholder="Repeat password"
                className="input-field"
              />
            </div>
          </div>

          <button type="submit" disabled={busy} className="btn-gold w-full py-3">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Create Account
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-royal hover:text-gold dark:text-gold">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
