-- =============================================================================
-- Maa Akshara Publications — Common Operational, Admin & Verification SQL
-- =============================================================================

-- 1. Promote an existing Supabase Auth user to Administrator
-- (Replace email before running in SQL Editor)
-- update public.profiles
-- set role = 'admin', updated_at = now()
-- where lower(email) = lower('admin@maaakshara.in');

-- 2. Verify a Razorpay payment atomically & auto-activate journal/subscription access
-- (Called by Node.js backend with service_role after HMAC-SHA256 verification)
-- select * from public.activate_verified_payment(
--   'order_xxxxxxxxxxxxxx',
--   'pay_yyyyyyyyyyyyyy',
--   'hmac_sha256_signature_hex'
-- );

-- 3. Check whether a specific user can read a journal's complete PDF
-- select public.has_journal_access(
--   (select id from public.journals where slug = 'libra-tech-world-vol-2-issue-1-2026'),
--   (select id from public.profiles where lower(email) = lower('reader@maaakshara.in'))
-- );

-- 4. User Purchase History (respects RLS automatically via security_invoker)
select
  purchased_at,
  payment_type,
  coalesce(journal_title, plan_name) as item,
  razorpay_order_id,
  razorpay_payment_id,
  amount_inr,
  status,
  is_verified,
  granted_via,
  access_expires_at
from public.purchase_history
where user_id = public.current_profile_id()
order by purchased_at desc;

-- 5. Admin: Monthly revenue breakdown (journals vs. subscriptions)
select * from public.admin_revenue_summary;

-- 6. Admin: Top-selling journals & views
select
  j.title,
  j.volume,
  j.issue,
  j.price_inr,
  j.views_count,
  count(p.id) filter (where p.status = 'paid' and p.is_verified) as paid_orders,
  coalesce(sum(p.amount_paise) filter (where p.status = 'paid' and p.is_verified), 0) / 100.0 as revenue_inr
from public.journals j
left join public.payments p on p.journal_id = j.id
group by j.id
order by revenue_inr desc, j.views_count desc;

-- 7. Admin: Manually grant or revoke complimentary access
-- Grant:
-- insert into public.user_journal_access (user_id, journal_id, granted_via, granted_by, notes)
-- values ('<user_uuid>', '<journal_uuid>', 'admin', public.current_profile_id(), 'Complimentary author copy')
-- on conflict (user_id, journal_id) do update
--   set revoked_at = null, revoked_by = null, granted_via = 'admin', granted_at = now(), notes = excluded.notes;
--
-- Revoke:
-- update public.user_journal_access
-- set revoked_at = now(), revoked_by = public.current_profile_id()
-- where user_id = '<user_uuid>' and journal_id = '<journal_uuid>';

-- 8. Admin: Inspect recent audit log trail
select
  created_at,
  actor_role,
  action,
  table_name,
  record_id,
  new_data
from public.audit_logs
order by created_at desc
limit 50;

-- 9. Admin: Inspect journal price change history
select
  h.changed_at,
  j.title,
  h.old_price_inr,
  h.new_price_inr,
  h.old_mrp_inr,
  h.new_mrp_inr
from public.journal_pricing_history h
join public.journals j on j.id = h.journal_id
order by h.changed_at desc;

-- 10. Optional pg_cron schedule to expire old subscriptions daily at 01:00 UTC
-- (Enable pg_cron extension first in Supabase Dashboard → Database → Extensions)
-- select cron.schedule(
--   'expire-stale-subscriptions',
--   '0 1 * * *',
--   $$select public.expire_stale_subscriptions();$$
-- );
