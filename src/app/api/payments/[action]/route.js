import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import Razorpay from 'razorpay';
import { z } from 'zod';
import { env, useLiveRazorpay } from '@/lib/server/env';
import { db } from '@/lib/server/db';
import { sendPaymentReceiptEmail } from '@/lib/server/email';
import {
  verifyRazorpaySignature,
  verifyWebhookSignature,
  signDemoSignature,
} from '@/lib/server/security';
import { requireUser, handleApiError } from '@/lib/server/nextAuth';

export const dynamic = 'force-dynamic';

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
  db.findUserById(payment.user_id)
    .then((u) => (u ? sendPaymentReceiptEmail({ user: u, payment, itemTitle }) : null))
    .catch(() => {});
}

export async function GET(req, { params }) {
  try {
    const { action } = await params;

    if (action === 'config') {
      return NextResponse.json({
        live_razorpay: useLiveRazorpay,
        demo_mode: !useLiveRazorpay && env.allowDemoMode,
        key_id: useLiveRazorpay ? env.razorpayKeyId : null,
        currency: 'INR',
      });
    }

    if (action === 'history') {
      const { user, error } = await requireUser(req);
      if (error) return error;
      const payments = await db.listPaymentsByUser(user.id);
      return NextResponse.json({
        payments: payments.map(({ razorpay_signature, ...p }) => ({
          ...p,
          signature_verified: Boolean(p.is_verified),
        })),
      });
    }

    return NextResponse.json({ error: 'API endpoint not found.' }, { status: 404 });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req, { params }) {
  try {
    const { action } = await params;

    if (action === 'webhook') {
      if (!env.razorpayWebhookSecret) {
        return NextResponse.json({ error: 'Webhook secret not configured.' }, { status: 503 });
      }
      const rawBody = await req.text();
      const sig = req.headers.get('x-razorpay-signature');
      if (!verifyWebhookSignature(Buffer.from(rawBody, 'utf8'), sig, env.razorpayWebhookSecret)) {
        return NextResponse.json({ error: 'Invalid webhook signature.' }, { status: 400 });
      }
      const event = JSON.parse(rawBody);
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
      return NextResponse.json({ received: true });
    }

    const { user, error } = await requireUser(req);
    if (error) return error;

    if (action === 'create-order') {
      const { payment_type, journal_id, plan_id } = createOrderSchema.parse(await req.json());
      let amountInr = 0;
      let description = '';
      let metadata = {};

      if (payment_type === 'journal') {
        const journal = await db.findJournalById(journal_id);
        if (!journal || !journal.is_published) {
          return NextResponse.json({ error: 'Journal not found or unavailable.' }, { status: 404 });
        }
        const existingAccess = await db.checkJournalAccess(user, journal.id);
        if (existingAccess.hasAccess && existingAccess.source !== 'subscription') {
          return NextResponse.json(
            { error: 'You already have access to this journal.', already_owned: true },
            { status: 409 }
          );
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
          return NextResponse.json({ error: 'Subscription plan not found.' }, { status: 404 });
        }
        amountInr = Number(plan.price_inr);
        description = `${plan.name} (${plan.duration_days} days)`;
        metadata = { plan_name: plan.name, duration_days: plan.duration_days };
      }

      const amountPaise = Math.round(amountInr * 100);
      if (amountPaise <= 0) {
        return NextResponse.json({ error: 'Invalid payable amount configured.' }, { status: 400 });
      }
      const receipt = `MA-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;

      if (useLiveRazorpay && razorpayClient) {
        const order = await razorpayClient.orders.create({
          amount: amountPaise,
          currency: 'INR',
          receipt,
          notes: {
            user_id: user.id,
            payment_type,
            journal_id: journal_id || '',
            plan_id: plan_id || '',
          },
        });
        const payment = await db.createPayment({
          user_id: user.id,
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
        return NextResponse.json(
          {
            mode: 'razorpay',
            key_id: env.razorpayKeyId,
            order_id: order.id,
            amount_paise: amountPaise,
            currency: 'INR',
            description,
            payment_record_id: payment.id,
            prefill: { name: user.full_name, email: user.email, contact: user.phone || '' },
          },
          { status: 201 }
        );
      }

      if (!env.allowDemoMode) {
        return NextResponse.json(
          { error: 'Payment gateway is not configured. Add Razorpay keys.' },
          { status: 503 }
        );
      }

      const demoOrderId = `order_demo_${crypto.randomBytes(6).toString('hex')}`;
      const payment = await db.createPayment({
        user_id: user.id,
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

      return NextResponse.json(
        {
          mode: 'demo',
          order_id: demoOrderId,
          amount_paise: amountPaise,
          currency: 'INR',
          description,
          payment_record_id: payment.id,
          prefill: { name: user.full_name, email: user.email, contact: user.phone || '' },
        },
        { status: 201 }
      );
    }

    if (action === 'verify') {
      const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = verifySchema.parse(
        await req.json()
      );
      const payment = await db.findPaymentByOrderId(razorpay_order_id);
      if (!payment) {
        return NextResponse.json({ error: 'Payment order not found.' }, { status: 404 });
      }
      if (payment.user_id !== user.id && user.role !== 'admin') {
        return NextResponse.json({ error: 'You cannot verify another user’s payment.' }, { status: 403 });
      }
      if (payment.status === 'paid' && payment.is_verified) {
        return NextResponse.json({ ok: true, already_verified: true, payment });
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
        return NextResponse.json({ error: 'Payment signature verification failed.' }, { status: 400 });
      }

      const updated = await db.updatePayment(payment.id, {
        status: 'paid',
        is_verified: true,
        razorpay_payment_id,
        razorpay_signature,
      });
      await activateEntitlement(updated);
      return NextResponse.json({
        ok: true,
        message: 'Payment verified and journal access activated.',
        payment: updated,
      });
    }

    if (action === 'demo-confirm') {
      if (useLiveRazorpay || !env.allowDemoMode) {
        return NextResponse.json({ error: 'Demo checkout is disabled in production.' }, { status: 403 });
      }
      const { order_id, outcome } = z
        .object({ order_id: z.string().min(4), outcome: z.enum(['success', 'failed']).default('success') })
        .parse(await req.json());
      const payment = await db.findPaymentByOrderId(order_id);
      if (!payment || payment.mode !== 'demo') {
        return NextResponse.json({ error: 'Sandbox order not found.' }, { status: 404 });
      }
      if (payment.user_id !== user.id) {
        return NextResponse.json({ error: 'Unauthorized order reference.' }, { status: 403 });
      }
      if (outcome === 'failed') {
        const failed = await db.updatePayment(payment.id, { status: 'failed', is_verified: false });
        return NextResponse.json({ ok: false, error: 'Simulated payment failure.', payment: failed }, { status: 400 });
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
      return NextResponse.json({
        ok: true,
        mode: 'demo',
        message: 'Sandbox payment verified and access activated immediately.',
        payment: updated,
      });
    }

    return NextResponse.json({ error: 'API endpoint not found.' }, { status: 404 });
  } catch (err) {
    return handleApiError(err);
  }
}
