import crypto from 'node:crypto';
import { Router } from 'express';
import Razorpay from 'razorpay';
import { z } from 'zod';
import { env, useLiveRazorpay } from '../config/env.js';
import { db } from '../lib/db.js';
import { sendPaymentReceiptEmail } from '../lib/email.js';
import {
  verifyRazorpaySignature,
  verifyWebhookSignature,
  signDemoSignature,
} from '../lib/security.js';
import { authenticate } from '../middleware/auth.js';
import { validate, asyncHandler } from '../middleware/errorHandler.js';

const router = Router();

const razorpayClient = useLiveRazorpay
  ? new Razorpay({ key_id: env.razorpayKeyId, key_secret: env.razorpayKeySecret })
  : null;

const createOrderSchema = z
  .object({
    payment_type: z.enum(['journal', 'subscription']).default('journal'),
    journal_id: z.string().uuid().optional(),
    plan_id: z.string().uuid().optional(),
  })
  .refine(
    (d) => (d.payment_type === 'journal' ? Boolean(d.journal_id) : Boolean(d.plan_id)),
    { message: 'journal_id is required for journal purchases, or plan_id for subscriptions.' }
  );

const verifySchema = z.object({
  razorpay_order_id: z.string().min(4),
  razorpay_payment_id: z.string().min(4),
  razorpay_signature: z.string().min(8),
});

async function activateEntitlement(payment) {
  let itemTitle = payment.metadata?.journal_title || payment.metadata?.plan_name || 'Journal Access';
  if (payment.payment_type === 'journal' && payment.journal_id) {
    await db.grantJournalAccess({
      user_id: payment.user_id,
      journal_id: payment.journal_id,
      payment_id: payment.id,
      granted_via: 'purchase',
      expires_at: null,
    });
  } else if (payment.payment_type === 'subscription' && payment.plan_id) {
    const plan = await db.findPlanById(payment.plan_id);
    if (plan) {
      itemTitle = plan.name;
      await db.createSubscription({
        user_id: payment.user_id,
        plan_id: plan.id,
        payment_id: payment.id,
        duration_days: plan.duration_days,
      });
    }
  }

  // Fire-and-forget receipt email via Resend
  db.findUserById(payment.user_id)
    .then((u) => {
      if (u) return sendPaymentReceiptEmail({ user: u, payment, itemTitle });
    })
    .catch(() => {});
}

// ── Public checkout config (never exposes secrets!) ───────────────────────────
router.get('/config', (_req, res) => {
  res.json({
    live_razorpay: useLiveRazorpay,
    demo_mode: !useLiveRazorpay && env.allowDemoMode,
    key_id: useLiveRazorpay ? env.razorpayKeyId : null,
    currency: 'INR',
  });
});

// ── Create Razorpay Order (server-side authoritative pricing) ─────────────────
router.post(
  '/create-order',
  authenticate,
  validate(createOrderSchema),
  asyncHandler(async (req, res) => {
    const { payment_type, journal_id, plan_id } = req.validated;

    let amountInr = 0;
    let description = '';
    let metadata = {};

    if (payment_type === 'journal') {
      const journal = await db.findJournalById(journal_id);
      if (!journal || !journal.is_published) {
        return res.status(404).json({ error: 'Journal not found or unavailable.' });
      }
      const existingAccess = await db.checkJournalAccess(req.user, journal.id);
      if (existingAccess.hasAccess && existingAccess.source !== 'subscription') {
        return res.status(409).json({
          error: 'You already have access to this journal.',
          already_owned: true,
        });
      }
      amountInr = Number(journal.price_inr);
      description = `${journal.title} (${journal.volume} ${journal.issue})`;
      metadata = {
        journal_title: journal.title,
        journal_slug: journal.slug,
        volume: journal.volume,
        issue: journal.issue,
        issn: journal.issn,
      };
    } else {
      const plan = await db.findPlanById(plan_id);
      if (!plan || !plan.is_active) {
        return res.status(404).json({ error: 'Subscription plan not found.' });
      }
      amountInr = Number(plan.price_inr);
      description = `${plan.name} (${plan.duration_days} days)`;
      metadata = { plan_name: plan.name, duration_days: plan.duration_days };
    }

    const amountPaise = Math.round(amountInr * 100);
    if (amountPaise <= 0) {
      return res.status(400).json({ error: 'Invalid payable amount configured.' });
    }

    const receipt = `MA-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;

    if (useLiveRazorpay && razorpayClient) {
      const order = await razorpayClient.orders.create({
        amount: amountPaise,
        currency: 'INR',
        receipt,
        notes: {
          user_id: req.user.id,
          payment_type,
          journal_id: journal_id || '',
          plan_id: plan_id || '',
        },
      });

      const payment = await db.createPayment({
        user_id: req.user.id,
        journal_id: journal_id || null,
        plan_id: plan_id || null,
        payment_type,
        razorpay_order_id: order.id,
        amount_paise: amountPaise,
        currency: 'INR',
        status: 'created',
        is_verified: false,
        mode: env.razorpayKeyId.startsWith('rzp_live_') ? 'live' : 'test',
        metadata: { ...metadata, receipt },
      });

      return res.status(201).json({
        mode: 'razorpay',
        key_id: env.razorpayKeyId,
        order_id: order.id,
        amount_paise: amountPaise,
        currency: 'INR',
        description,
        payment_record_id: payment.id,
        prefill: {
          name: req.user.full_name,
          email: req.user.email,
          contact: req.user.phone || '',
        },
      });
    }

    if (!env.allowDemoMode) {
      return res.status(503).json({
        error: 'Payment gateway is not configured. Please add Razorpay keys on the server.',
      });
    }

    const demoOrderId = `order_demo_${crypto.randomBytes(6).toString('hex')}`;
    const payment = await db.createPayment({
      user_id: req.user.id,
      journal_id: journal_id || null,
      plan_id: plan_id || null,
      payment_type,
      razorpay_order_id: demoOrderId,
      amount_paise: amountPaise,
      currency: 'INR',
      status: 'created',
      is_verified: false,
      mode: 'demo',
      metadata: { ...metadata, receipt },
    });

    res.status(201).json({
      mode: 'demo',
      order_id: demoOrderId,
      amount_paise: amountPaise,
      currency: 'INR',
      description,
      payment_record_id: payment.id,
      prefill: {
        name: req.user.full_name,
        email: req.user.email,
        contact: req.user.phone || '',
      },
    });
  })
);

// ── Verify Razorpay Payment Signature & Activate Access ───────────────────────
router.post(
  '/verify',
  authenticate,
  validate(verifySchema),
  asyncHandler(async (req, res) => {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.validated;

    const payment = await db.findPaymentByOrderId(razorpay_order_id);
    if (!payment) {
      return res.status(404).json({ error: 'Payment order not found.' });
    }
    if (payment.user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'You cannot verify another user’s payment.' });
    }

    if (payment.status === 'paid' && payment.is_verified) {
      return res.json({ ok: true, already_verified: true, payment });
    }

    let valid = false;
    if (payment.mode === 'demo' && env.allowDemoMode && !useLiveRazorpay) {
      const expected = signDemoSignature(razorpay_order_id, razorpay_payment_id);
      const a = Buffer.from(expected, 'utf8');
      const b = Buffer.from(String(razorpay_signature), 'utf8');
      valid = a.length === b.length && crypto.timingSafeEqual(a, b);
    } else {
      valid = verifyRazorpaySignature({
        orderId: razorpay_order_id,
        paymentId: razorpay_payment_id,
        signature: razorpay_signature,
        secret: env.razorpayKeySecret,
      });
    }

    if (!valid) {
      await db.updatePayment(payment.id, {
        status: 'failed',
        is_verified: false,
        razorpay_payment_id,
      });
      return res.status(400).json({ error: 'Payment signature verification failed.' });
    }

    const updated = await db.updatePayment(payment.id, {
      status: 'paid',
      is_verified: true,
      razorpay_payment_id,
      razorpay_signature,
    });

    await activateEntitlement(updated);

    res.json({
      ok: true,
      message: 'Payment verified and journal access activated.',
      payment: updated,
    });
  })
);

// ── Sandbox Simulator Confirmation (ONLY active when Razorpay keys are absent) ─
router.post(
  '/demo-confirm',
  authenticate,
  validate(z.object({ order_id: z.string().min(4), outcome: z.enum(['success', 'failed']).default('success') })),
  asyncHandler(async (req, res) => {
    if (useLiveRazorpay || !env.allowDemoMode) {
      return res.status(403).json({ error: 'Demo checkout is disabled in production.' });
    }

    const payment = await db.findPaymentByOrderId(req.validated.order_id);
    if (!payment || payment.mode !== 'demo') {
      return res.status(404).json({ error: 'Sandbox order not found.' });
    }
    if (payment.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized order reference.' });
    }

    if (req.validated.outcome === 'failed') {
      const failed = await db.updatePayment(payment.id, { status: 'failed', is_verified: false });
      return res.status(400).json({ ok: false, error: 'Simulated payment failure.', payment: failed });
    }

    const demoPaymentId = `pay_demo_${crypto.randomBytes(6).toString('hex')}`;
    const demoSig = signDemoSignature(payment.razorpay_order_id, demoPaymentId);

    const updated = await db.updatePayment(payment.id, {
      status: 'paid',
      is_verified: true,
      razorpay_payment_id: demoPaymentId,
      razorpay_signature: demoSig,
    });

    await activateEntitlement(updated);

    res.json({
      ok: true,
      mode: 'demo',
      message: 'Sandbox payment verified and access activated immediately.',
      payment: updated,
    });
  })
);

// ── Razorpay Webhook (raw body mounted in index.js) ───────────────────────────
router.post(
  '/webhook',
  asyncHandler(async (req, res) => {
    if (!env.razorpayWebhookSecret) {
      return res.status(503).json({ error: 'Webhook secret not configured.' });
    }
    const sig = req.headers['x-razorpay-signature'];
    const rawBody = req.rawBody;
    if (!verifyWebhookSignature(rawBody, sig, env.razorpayWebhookSecret)) {
      return res.status(400).json({ error: 'Invalid webhook signature.' });
    }

    const event = req.body;
    const entity = event?.payload?.payment?.entity;
    if (entity?.order_id) {
      const payment = await db.findPaymentByOrderId(entity.order_id);
      if (payment) {
        if (event.event === 'payment.captured' || event.event === 'order.paid') {
          if (payment.status !== 'paid') {
            const updated = await db.updatePayment(payment.id, {
              status: 'paid',
              is_verified: true,
              razorpay_payment_id: entity.id || payment.razorpay_payment_id,
            });
            await activateEntitlement(updated);
          }
        } else if (event.event === 'payment.failed' && payment.status === 'created') {
          await db.updatePayment(payment.id, {
            status: 'failed',
            razorpay_payment_id: entity.id || null,
          });
        }
      }
    }

    res.json({ received: true });
  })
);

// ── Authenticated User Payment History ────────────────────────────────────────
router.get(
  '/history',
  authenticate,
  asyncHandler(async (req, res) => {
    const payments = await db.listPaymentsByUser(req.user.id);
    const safePayments = payments.map(({ razorpay_signature, ...p }) => ({
      ...p,
      signature_verified: Boolean(p.is_verified),
    }));
    res.json({ payments: safePayments });
  })
);

export default router;
