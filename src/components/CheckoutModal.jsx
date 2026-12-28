'use client';

import { useState } from 'react';
import { ShieldCheck, Lock, X, Loader2, CheckCircle2, AlertTriangle } from 'lucide-react';
import { apiRequest } from '../lib/api.js';
import { formatPaise } from '../lib/format.js';

/**
 * Handles both live Razorpay Checkout AND the verified Sandbox Simulator
 * when RAZORPAY_KEY_ID is not configured on the server.
 */
export function useCheckout({ onSuccess, onError }) {
  const [demoOrder, setDemoOrder] = useState(null);
  const [busy, setBusy] = useState(false);

  const startCheckout = async ({ payment_type = 'journal', journal_id, plan_id }) => {
    setBusy(true);
    try {
      const order = await apiRequest('/payments/create-order', {
        method: 'POST',
        body: { payment_type, journal_id, plan_id },
      });

      if (order.mode === 'razorpay') {
        if (!window.Razorpay) {
          throw new Error('Razorpay Checkout SDK failed to load. Please refresh and try again.');
        }

        const rzp = new window.Razorpay({
          key: order.key_id,
          amount: order.amount_paise,
          currency: order.currency || 'INR',
          name: 'Maa Akshara Publications',
          description: order.description,
          order_id: order.order_id,
          prefill: order.prefill,
          theme: { color: '#0b1b3a' },
          handler: async (response) => {
            try {
              setBusy(true);
              const verified = await apiRequest('/payments/verify', {
                method: 'POST',
                body: {
                  razorpay_order_id: response.razorpay_order_id,
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_signature: response.razorpay_signature,
                },
              });
              onSuccess?.(verified);
            } catch (err) {
              onError?.(err);
            } finally {
              setBusy(false);
            }
          },
          modal: {
            ondismiss: () => setBusy(false),
          },
        });

        rzp.on('payment.failed', (resp) => {
          setBusy(false);
          onError?.(new Error(resp?.error?.description || 'Payment failed or cancelled.'));
        });

        rzp.open();
        return;
      }

      // Verified sandbox demo checkout modal
      setDemoOrder(order);
      setBusy(false);
    } catch (err) {
      setBusy(false);
      onError?.(err);
    }
  };

  const confirmDemo = async (outcome = 'success') => {
    if (!demoOrder) return;
    setBusy(true);
    try {
      const res = await apiRequest('/payments/demo-confirm', {
        method: 'POST',
        body: { order_id: demoOrder.order_id, outcome },
      });
      setDemoOrder(null);
      onSuccess?.(res);
    } catch (err) {
      setDemoOrder(null);
      onError?.(err);
    } finally {
      setBusy(false);
    }
  };

  const modal = demoOrder ? (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-gold/40 bg-white shadow-2xl dark:bg-[#121d38]">
        <div className="flex items-center justify-between bg-navy px-5 py-4 text-white">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold">
              Razorpay Sandbox Simulator
            </p>
            <h3 className="font-serif text-lg font-bold">Maa Akshara Checkout</h3>
          </div>
          <button
            onClick={() => setDemoOrder(null)}
            className="rounded-full p-1 text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900 dark:bg-amber-950/30 dark:border-amber-800/50 dark:text-amber-200 flex gap-2.5">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>
              <strong>Sandbox Test Mode:</strong> Live Razorpay keys are not yet configured in{' '}
              <code>server/.env</code>. This simulates a signed server-verified payment so you can
              test instant access activation end-to-end.
            </span>
          </div>

          <div className="rounded-xl border border-slate-200 p-4 dark:border-[#24325a]">
            <p className="text-xs text-slate-500 dark:text-slate-400">Item</p>
            <p className="font-semibold text-navy dark:text-white">{demoOrder.description}</p>
            <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-[#24325a]">
              <span className="text-sm text-slate-500">Order ID</span>
              <code className="text-xs font-mono text-slate-600 dark:text-slate-300">
                {demoOrder.order_id}
              </code>
            </div>
            <div className="mt-2 flex items-center justify-between">
              <span className="text-sm font-medium text-navy dark:text-white">Total Payable</span>
              <span className="text-xl font-bold text-navy dark:text-gold">
                {formatPaise(demoOrder.amount_paise)}
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-2.5">
            <button
              onClick={() => confirmDemo('success')}
              disabled={busy}
              className="btn-gold w-full py-3"
            >
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
              Simulate Successful Payment
            </button>
            <button
              onClick={() => confirmDemo('failed')}
              disabled={busy}
              className="btn-outline w-full py-2 text-rose-600 border-rose-200 hover:border-rose-400 dark:text-rose-400"
            >
              Simulate Failed Payment
            </button>
          </div>

          <p className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
            <Lock className="h-3 w-3" />
            Server-side signature verification enabled
            <ShieldCheck className="h-3 w-3 text-emerald-500" />
          </p>
        </div>
      </div>
    </div>
  ) : null;

  return { startCheckout, busy, modal };
}
