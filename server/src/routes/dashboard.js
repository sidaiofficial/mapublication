import { Router } from 'express';
import { db } from '../lib/db.js';
import { sanitizeJournal } from '../lib/security.js';
import { authenticate } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = Router();

router.get(
  '/overview',
  authenticate,
  asyncHandler(async (req, res) => {
    const [journals, categories, grants, payments, subs, plans, logs] = await Promise.all([
      db.listJournals({ includeUnpublished: true }),
      db.listCategories(),
      db.listAccessByUser(req.user.id),
      db.listPaymentsByUser(req.user.id),
      db.listSubscriptionsByUser(req.user.id),
      db.listSubscriptionPlans({ includeInactive: true }),
      db.listReadingLogsByUser(req.user.id),
    ]);

    const catMap = new Map(categories.map((c) => [c.id, c]));
    const journalMap = new Map(journals.map((j) => [j.id, j]));
    const planMap = new Map(plans.map((p) => [p.id, p]));
    const logMap = new Map(logs.map((l) => [l.journal_id, l]));

    const now = Date.now();
    const activeSubscription =
      subs.find((s) => s.status === 'active' && new Date(s.ends_at).getTime() > now) || null;

    const purchasedJournals = grants
      .filter((g) => !g.expires_at || new Date(g.expires_at).getTime() > now)
      .map((g) => {
        const j = journalMap.get(g.journal_id);
        if (!j) return null;
        return {
          ...sanitizeJournal(j, {
            includeAccess: true,
            hasAccess: true,
            accessSource: g.granted_via,
          }),
          category: catMap.get(j.category_id) || null,
          granted_at: g.granted_at,
          granted_via: g.granted_via,
          reading_log: logMap.get(j.id) || null,
        };
      })
      .filter(Boolean);

    const safePayments = payments.map(({ razorpay_signature, ...p }) => ({
      ...p,
      signature_verified: Boolean(p.is_verified),
      journal_title: p.journal_id ? journalMap.get(p.journal_id)?.title || p.metadata?.journal_title : null,
      plan_name: p.plan_id ? planMap.get(p.plan_id)?.name || p.metadata?.plan_name : null,
    }));

    const totalSpentInr = payments
      .filter((p) => p.status === 'paid')
      .reduce((sum, p) => sum + Number(p.amount_paise || 0) / 100, 0);

    res.json({
      stats: {
        owned_journals: req.user.role === 'admin' ? journals.length : purchasedJournals.length,
        total_spent_inr: totalSpentInr,
        total_orders: payments.filter((p) => p.status === 'paid').length,
        journals_read: logs.length,
      },
      purchased_journals: purchasedJournals,
      active_subscription: activeSubscription
        ? { ...activeSubscription, plan: planMap.get(activeSubscription.plan_id) || null }
        : null,
      subscriptions: subs.map((s) => ({ ...s, plan: planMap.get(s.plan_id) || null })),
      payments: safePayments,
      recent_reading: logs.slice(0, 5).map((l) => ({
        ...l,
        journal: journalMap.get(l.journal_id)
          ? sanitizeJournal(journalMap.get(l.journal_id))
          : null,
      })),
    });
  })
);

export default router;
