-- =============================================================================
-- Maa Akshara Publications — Complete Supabase PostgreSQL Schema
-- =============================================================================
-- Includes:
--   1.  Extensions
--   2.  User Profiles & Admin Roles (synced with Supabase auth.users)
--   3.  Categories, Journals & Public Table of Contents (Index Preview)
--   4.  PDF & Asset Storage Metadata (private vs. public)
--   5.  Pricing History & Subscription Plans
--   6.  Razorpay Payments, Webhook Idempotency & Purchase History View
--   7.  Entitlements (user_journal_access) & Subscriptions
--   8.  Reading Logs & Short-Lived Reader Session Registry
--   9.  Contact Messages, Newsletter & Immutable Audit Logs
--   10. Security Helper Functions (SECURITY DEFINER, recursion-safe)
--   11. Triggers (updated_at, auth sync, privilege guard, price log, audit log)
--   12. Row Level Security (RLS) Policies on EVERY table
--   13. Secure Supabase Storage Buckets & storage.objects Policies
--   14. Explicit Role-Based Permissions (GRANT / REVOKE & Column Security)
--
-- How to run:
--   Supabase Dashboard → SQL Editor → New Query → Paste & Run this file.
--   Then run supabase/seed.sql.
-- =============================================================================

-- ─── 1. Extensions ───────────────────────────────────────────────────────────
create extension if not exists "pgcrypto";

-- ─── 2. User Profiles & Role-Based Identity ──────────────────────────────────
-- Links directly to auth.users(id) when using Supabase Auth.
-- For Express-managed JWT accounts, id can also be generated independently.
create table if not exists public.profiles (
  id             uuid primary key default gen_random_uuid(),
  auth_user_id   uuid unique references auth.users(id) on delete cascade,
  full_name      text not null check (char_length(trim(full_name)) between 2 and 120),
  email          text not null check (position('@' in email) > 1),
  password_hash  text, -- REVOKED from anon/authenticated; only for non-Supabase-Auth backend
  phone          text not null default '',
  institution    text not null default '',
  avatar_url     text not null default '',
  role           text not null default 'user' check (role in ('user', 'admin')),
  is_active      boolean not null default true,
  last_login_at  timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create unique index if not exists uq_profiles_email_lower on public.profiles (lower(email));
create index if not exists idx_profiles_auth_user_id on public.profiles (auth_user_id);
create index if not exists idx_profiles_role on public.profiles (role) where is_active = true;

-- ─── 3. Categories ───────────────────────────────────────────────────────────
create table if not exists public.categories (
  id          uuid primary key default gen_random_uuid(),
  name        text not null unique check (char_length(trim(name)) between 2 and 100),
  slug        text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  description text not null default '',
  color       text not null default '#1d4ed8',
  sort_order  integer not null default 0 check (sort_order >= 0),
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists idx_categories_slug on public.categories (slug);
create index if not exists idx_categories_active_sort on public.categories (is_active, sort_order);

-- ─── 4. Journals & Journal-Wise Pricing ──────────────────────────────────────
create table if not exists public.journals (
  id                uuid primary key default gen_random_uuid(),
  title             text not null check (char_length(trim(title)) >= 2),
  subtitle          text not null default '',
  slug              text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  description       text not null default '',
  issn              text not null default '',
  doi               text not null default '',
  volume            text not null default '',
  issue             text not null default '',
  publication_year  integer not null default extract(year from now())::integer
                      check (publication_year between 1900 and 2100),
  page_count        integer not null default 0 check (page_count >= 0),
  language          text not null default 'English',
  publisher         text not null default 'Maa Akshara Group of Publications',
  editor_in_chief   text not null default '',
  -- Pricing (INR)
  price_inr         numeric(10,2) not null default 0 check (price_inr >= 0),
  mrp_inr           numeric(10,2) not null default 0 check (mrp_inr >= 0),
  currency          text not null default 'INR' check (currency = 'INR'),
  -- Relations
  category_id       uuid references public.categories(id) on delete set null,
  created_by        uuid references public.profiles(id) on delete set null,
  -- Public visual assets & preview
  cover_url         text not null default '',
  preview_image_url text not null default '',
  -- PRIVATE object keys (column-level SELECT REVOKED from anon & authenticated!)
  preview_pdf_path  text not null default '',
  full_pdf_path     text not null default '',
  -- Visibility & stats
  is_featured       boolean not null default false,
  is_published      boolean not null default true,
  published_at      timestamptz,
  views_count       integer not null default 0 check (views_count >= 0),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  constraint chk_journals_mrp_gte_price check (mrp_inr = 0 or mrp_inr >= price_inr)
);

create index if not exists idx_journals_slug on public.journals (slug);
create index if not exists idx_journals_category on public.journals (category_id);
create index if not exists idx_journals_catalog on public.journals (is_published, is_featured, created_at desc);
create index if not exists idx_journals_year on public.journals (publication_year desc);
create index if not exists idx_journals_price on public.journals (price_inr);
create index if not exists idx_journals_search on public.journals
  using gin (to_tsvector('english', coalesce(title,'') || ' ' || coalesce(subtitle,'') || ' ' || coalesce(issn,'') || ' ' || coalesce(description,'')));

-- ─── 5. Journal Table of Contents (Public Free Index / Preview) ──────────────
create table if not exists public.journal_toc_items (
  id          uuid primary key default gen_random_uuid(),
  journal_id  uuid not null references public.journals(id) on delete cascade,
  serial_no   integer not null check (serial_no > 0),
  title       text not null,
  authors     text not null,
  page_range  text not null,
  start_page  integer not null default 1 check (start_page > 0),
  abstract    text not null default '',
  created_at  timestamptz not null default now(),
  constraint uq_toc_journal_serial unique (journal_id, serial_no)
);

create index if not exists idx_toc_journal on public.journal_toc_items (journal_id, serial_no);

-- ─── 6. PDF & Asset Storage Metadata ─────────────────────────────────────────
-- Maps every Supabase Storage object to its owning journal & access tier.
create table if not exists public.journal_files (
  id               uuid primary key default gen_random_uuid(),
  journal_id       uuid not null references public.journals(id) on delete cascade,
  file_kind        text not null check (file_kind in ('full_pdf', 'preview_pdf', 'cover_image', 'preview_image')),
  bucket_id        text not null check (bucket_id in ('journal-pdfs', 'journal-covers', 'journal-assets')),
  object_path      text not null,
  original_name    text not null default '',
  mime_type        text not null,
  size_bytes       bigint not null default 0 check (size_bytes >= 0),
  sha256_checksum  text not null default '',
  version_no       integer not null default 1 check (version_no > 0),
  is_active        boolean not null default true,
  uploaded_by      uuid references public.profiles(id) on delete set null,
  created_at       timestamptz not null default now(),
  constraint uq_journal_files_bucket_path unique (bucket_id, object_path),
  constraint chk_full_pdf_private_bucket check (
    file_kind <> 'full_pdf' or bucket_id = 'journal-pdfs'
  )
);

create index if not exists idx_journal_files_journal on public.journal_files (journal_id, file_kind, is_active);
create index if not exists idx_journal_files_path on public.journal_files (bucket_id, object_path);

-- ─── 7. Journal Pricing History (Immutable Audit Trail) ──────────────────────
create table if not exists public.journal_pricing_history (
  id             uuid primary key default gen_random_uuid(),
  journal_id     uuid not null references public.journals(id) on delete cascade,
  old_price_inr  numeric(10,2),
  new_price_inr  numeric(10,2) not null,
  old_mrp_inr    numeric(10,2),
  new_mrp_inr    numeric(10,2) not null,
  changed_by     uuid references public.profiles(id) on delete set null,
  changed_at     timestamptz not null default now()
);

create index if not exists idx_pricing_history_journal on public.journal_pricing_history (journal_id, changed_at desc);

-- ─── 8. Subscription Plans ───────────────────────────────────────────────────
create table if not exists public.subscription_plans (
  id             uuid primary key default gen_random_uuid(),
  name           text not null,
  slug           text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  description    text not null default '',
  duration_days  integer not null check (duration_days > 0 and duration_days <= 3650),
  price_inr      numeric(10,2) not null check (price_inr > 0),
  currency       text not null default 'INR' check (currency = 'INR'),
  is_active      boolean not null default true,
  features       jsonb not null default '[]'::jsonb,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create index if not exists idx_plans_active_price on public.subscription_plans (is_active, price_inr);

-- ─── 9. Razorpay Payment Transactions ────────────────────────────────────────
create table if not exists public.payments (
  id                   uuid primary key default gen_random_uuid(),
  user_id              uuid not null references public.profiles(id) on delete cascade,
  journal_id           uuid references public.journals(id) on delete set null,
  plan_id              uuid references public.subscription_plans(id) on delete set null,
  payment_type         text not null check (payment_type in ('journal', 'subscription')),
  razorpay_order_id    text not null unique,
  razorpay_payment_id  text unique,
  razorpay_signature   text, -- REVOKED from anon/authenticated
  amount_paise         integer not null check (amount_paise >= 0),
  currency             text not null default 'INR' check (currency = 'INR'),
  status               text not null default 'created'
                         check (status in ('created', 'authorized', 'paid', 'failed', 'refunded')),
  is_verified          boolean not null default false,
  verified_at          timestamptz,
  mode                 text not null default 'live' check (mode in ('live', 'test', 'demo')),
  failure_reason       text,
  receipt_no           text unique,
  metadata             jsonb not null default '{}'::jsonb,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  constraint chk_payment_target check (
    (payment_type = 'journal' and journal_id is not null and plan_id is null) or
    (payment_type = 'subscription' and plan_id is not null and journal_id is null)
  )
);

create index if not exists idx_payments_user_created on public.payments (user_id, created_at desc);
create index if not exists idx_payments_status on public.payments (status, created_at desc);
create index if not exists idx_payments_journal on public.payments (journal_id) where journal_id is not null;
create index if not exists idx_payments_plan on public.payments (plan_id) where plan_id is not null;

-- ─── 10. Razorpay Webhook Event Log (Idempotency) ────────────────────────────
create table if not exists public.payment_webhook_events (
  id               uuid primary key default gen_random_uuid(),
  event_id         text not null unique,
  event_type       text not null,
  order_id         text,
  payment_id       text,
  signature_valid  boolean not null default false,
  processed        boolean not null default false,
  payload          jsonb not null default '{}'::jsonb,
  error_message    text,
  received_at      timestamptz not null default now(),
  processed_at     timestamptz
);

create index if not exists idx_webhooks_order on public.payment_webhook_events (order_id);
create index if not exists idx_webhooks_processed on public.payment_webhook_events (processed, received_at);

-- ─── 11. User Journal Access (Entitlements) ──────────────────────────────────
create table if not exists public.user_journal_access (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.profiles(id) on delete cascade,
  journal_id   uuid not null references public.journals(id) on delete cascade,
  payment_id   uuid references public.payments(id) on delete set null,
  granted_via  text not null default 'purchase' check (granted_via in ('purchase', 'admin', 'subscription')),
  granted_by   uuid references public.profiles(id) on delete set null,
  granted_at   timestamptz not null default now(),
  expires_at   timestamptz,
  revoked_at   timestamptz,
  revoked_by   uuid references public.profiles(id) on delete set null,
  notes        text not null default '',
  constraint uq_user_journal_access unique (user_id, journal_id)
);

create index if not exists idx_access_user_active on public.user_journal_access (user_id, journal_id)
  where revoked_at is null;
create index if not exists idx_access_journal on public.user_journal_access (journal_id);

-- ─── 12. User Subscriptions ──────────────────────────────────────────────────
create table if not exists public.subscriptions (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles(id) on delete cascade,
  plan_id     uuid not null references public.subscription_plans(id) on delete restrict,
  payment_id  uuid references public.payments(id) on delete set null,
  status      text not null default 'active' check (status in ('active', 'expired', 'cancelled')),
  starts_at   timestamptz not null default now(),
  ends_at     timestamptz not null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint chk_subscription_dates check (ends_at > starts_at)
);

create index if not exists idx_subscriptions_user_active on public.subscriptions (user_id, status, ends_at desc);

-- ─── 13. Reading Logs & Reader Session Registry ──────────────────────────────
create table if not exists public.reading_logs (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.profiles(id) on delete cascade,
  journal_id    uuid not null references public.journals(id) on delete cascade,
  last_page     integer not null default 1 check (last_page >= 1),
  opens_count   integer not null default 1 check (opens_count >= 1),
  last_read_at  timestamptz not null default now(),
  constraint uq_reading_logs_user_journal unique (user_id, journal_id)
);

create index if not exists idx_reading_logs_user on public.reading_logs (user_id, last_read_at desc);

create table if not exists public.reader_sessions (
  id          uuid primary key default gen_random_uuid(),
  token_jti   text not null unique,
  user_id     uuid not null references public.profiles(id) on delete cascade,
  journal_id  uuid not null references public.journals(id) on delete cascade,
  ip_address  inet,
  user_agent  text not null default '',
  expires_at  timestamptz not null,
  revoked_at  timestamptz,
  created_at  timestamptz not null default now()
);

create index if not exists idx_reader_sessions_user on public.reader_sessions (user_id, expires_at desc);
create index if not exists idx_reader_sessions_journal on public.reader_sessions (journal_id);

-- ─── 14. Contact Messages & Newsletter ───────────────────────────────────────
create table if not exists public.contact_messages (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(trim(name)) between 2 and 120),
  email       text not null check (position('@' in email) > 1),
  subject     text not null check (char_length(trim(subject)) between 3 and 180),
  message     text not null check (char_length(trim(message)) between 10 and 3000),
  status      text not null default 'new' check (status in ('new', 'replied', 'closed')),
  handled_by  uuid references public.profiles(id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists idx_contact_status on public.contact_messages (status, created_at desc);

create table if not exists public.newsletter_subscribers (
  id          uuid primary key default gen_random_uuid(),
  email       text not null check (position('@' in email) > 1),
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);

create unique index if not exists uq_newsletter_email_lower on public.newsletter_subscribers (lower(email));

-- ─── 15. Immutable Audit Logs ────────────────────────────────────────────────
create table if not exists public.audit_logs (
  id          uuid primary key default gen_random_uuid(),
  actor_id    uuid references public.profiles(id) on delete set null,
  actor_role  text not null default 'system',
  action      text not null check (action in ('INSERT', 'UPDATE', 'DELETE', 'ACCESS_GRANT', 'ACCESS_REVOKE', 'PAYMENT_VERIFIED', 'READ_SESSION')),
  table_name  text not null,
  record_id   text,
  old_data    jsonb,
  new_data    jsonb,
  ip_address  inet,
  created_at  timestamptz not null default now()
);

create index if not exists idx_audit_table_record on public.audit_logs (table_name, record_id);
create index if not exists idx_audit_actor on public.audit_logs (actor_id, created_at desc);
create index if not exists idx_audit_created on public.audit_logs (created_at desc);

-- =============================================================================
-- 16. SECURITY HELPER FUNCTIONS (SECURITY DEFINER, recursion-safe)
-- =============================================================================

-- Resolve the public.profiles.id linked to the current Supabase Auth user
create or replace function public.current_profile_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select p.id
  from public.profiles p
  where p.auth_user_id = auth.uid()
     or p.id = auth.uid()
  limit 1;
$$;

-- Returns true iff caller is an active Administrator
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    where (p.auth_user_id = auth.uid() or p.id = auth.uid())
      and p.role = 'admin'
      and p.is_active = true
  );
$$;

-- Returns true iff given profile has an active, non-expired subscription
create or replace function public.has_active_subscription(p_profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.subscriptions s
    where s.user_id = p_profile_id
      and s.status = 'active'
      and s.starts_at <= now()
      and s.ends_at > now()
  );
$$;

-- Core authorization check: can p_profile_id read the full PDF of p_journal_id?
create or replace function public.has_journal_access(
  p_journal_id uuid,
  p_profile_id uuid default public.current_profile_id()
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    p_profile_id is not null
    and exists (
      select 1
      from public.profiles pr
      where pr.id = p_profile_id
        and pr.is_active = true
        and (
          pr.role = 'admin'
          or exists (
            select 1
            from public.user_journal_access uja
            where uja.user_id = p_profile_id
              and uja.journal_id = p_journal_id
              and uja.revoked_at is null
              and (uja.expires_at is null or uja.expires_at > now())
          )
          or public.has_active_subscription(p_profile_id)
        )
    );
$$;

-- Atomic server-side payment verification & entitlement activation RPC
-- (EXECUTE granted ONLY to service_role — never callable by browsers!)
create or replace function public.activate_verified_payment(
  p_razorpay_order_id   text,
  p_razorpay_payment_id text,
  p_razorpay_signature  text
)
returns public.payments
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_payment public.payments;
  v_plan    public.subscription_plans;
begin
  select * into v_payment
  from public.payments
  where razorpay_order_id = p_razorpay_order_id
  for update;

  if not found then
    raise exception 'Payment order % not found', p_razorpay_order_id;
  end if;

  if v_payment.status = 'paid' and v_payment.is_verified then
    return v_payment; -- Idempotent
  end if;

  update public.payments
  set status = 'paid',
      is_verified = true,
      verified_at = now(),
      razorpay_payment_id = p_razorpay_payment_id,
      razorpay_signature = p_razorpay_signature,
      updated_at = now()
  where id = v_payment.id
  returning * into v_payment;

  if v_payment.payment_type = 'journal' and v_payment.journal_id is not null then
    insert into public.user_journal_access (
      user_id, journal_id, payment_id, granted_via, granted_at, expires_at, revoked_at
    )
    values (
      v_payment.user_id, v_payment.journal_id, v_payment.id, 'purchase', now(), null, null
    )
    on conflict (user_id, journal_id) do update
      set payment_id = excluded.payment_id,
          granted_via = 'purchase',
          granted_at = now(),
          expires_at = null,
          revoked_at = null,
          revoked_by = null;
  elsif v_payment.payment_type = 'subscription' and v_payment.plan_id is not null then
    select * into v_plan
    from public.subscription_plans
    where id = v_payment.plan_id;

    if found then
      insert into public.subscriptions (
        user_id, plan_id, payment_id, status, starts_at, ends_at
      )
      values (
        v_payment.user_id,
        v_plan.id,
        v_payment.id,
        'active',
        now(),
        now() + make_interval(days => v_plan.duration_days)
      );
    end if;
  end if;

  insert into public.audit_logs (actor_id, actor_role, action, table_name, record_id, new_data)
  values (
    v_payment.user_id,
    'service_role',
    'PAYMENT_VERIFIED',
    'payments',
    v_payment.id::text,
    jsonb_build_object(
      'razorpay_order_id', v_payment.razorpay_order_id,
      'razorpay_payment_id', v_payment.razorpay_payment_id,
      'payment_type', v_payment.payment_type,
      'amount_paise', v_payment.amount_paise
    )
  );

  return v_payment;
end;
$$;

-- Scheduled maintenance helper: mark elapsed subscriptions as expired
create or replace function public.expire_stale_subscriptions()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  update public.subscriptions
  set status = 'expired',
      updated_at = now()
  where status = 'active'
    and ends_at <= now();
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

-- =============================================================================
-- 17. TRIGGERS
-- =============================================================================

-- 17a. Automatic updated_at maintenance
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated on public.profiles;
create trigger trg_profiles_updated before update on public.profiles
  for each row execute function public.handle_updated_at();

drop trigger if exists trg_categories_updated on public.categories;
create trigger trg_categories_updated before update on public.categories
  for each row execute function public.handle_updated_at();

drop trigger if exists trg_journals_updated on public.journals;
create trigger trg_journals_updated before update on public.journals
  for each row execute function public.handle_updated_at();

drop trigger if exists trg_plans_updated on public.subscription_plans;
create trigger trg_plans_updated before update on public.subscription_plans
  for each row execute function public.handle_updated_at();

drop trigger if exists trg_payments_updated on public.payments;
create trigger trg_payments_updated before update on public.payments
  for each row execute function public.handle_updated_at();

drop trigger if exists trg_subscriptions_updated on public.subscriptions;
create trigger trg_subscriptions_updated before update on public.subscriptions
  for each row execute function public.handle_updated_at();

drop trigger if exists trg_contact_updated on public.contact_messages;
create trigger trg_contact_updated before update on public.contact_messages
  for each row execute function public.handle_updated_at();

-- 17b. Sync new Supabase Auth signups → public.profiles (always defaults role='user')
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, auth_user_id, full_name, email, phone, institution, role)
  values (
    new.id,
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(new.email, '@', 1)),
    lower(new.email),
    coalesce(new.raw_user_meta_data ->> 'phone', ''),
    coalesce(new.raw_user_meta_data ->> 'institution', ''),
    'user' -- NEVER trust client-supplied role during signup
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

-- 17c. Prevent non-admins from escalating their own role or reactivating themselves
create or replace function public.prevent_profile_privilege_escalation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if coalesce(auth.role(), '') = 'authenticated' and not public.is_admin() then
    if new.role is distinct from old.role then
      raise exception 'Only administrators can change user roles.';
    end if;
    if new.is_active is distinct from old.is_active then
      raise exception 'Only administrators can change account active status.';
    end if;
    if new.auth_user_id is distinct from old.auth_user_id then
      raise exception 'Cannot modify auth_user_id.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_profiles_guard on public.profiles;
create trigger trg_profiles_guard before update on public.profiles
  for each row execute function public.prevent_profile_privilege_escalation();

-- 17d. Automatically record journal-wise price changes
create or replace function public.log_journal_price_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.journal_pricing_history (
      journal_id, old_price_inr, new_price_inr, old_mrp_inr, new_mrp_inr, changed_by
    ) values (
      new.id, null, new.price_inr, null, new.mrp_inr, public.current_profile_id()
    );
  elsif new.price_inr is distinct from old.price_inr or new.mrp_inr is distinct from old.mrp_inr then
    insert into public.journal_pricing_history (
      journal_id, old_price_inr, new_price_inr, old_mrp_inr, new_mrp_inr, changed_by
    ) values (
      new.id, old.price_inr, new.price_inr, old.mrp_inr, new.mrp_inr, public.current_profile_id()
    );
  end if;
  return new;
end;
$$;

drop trigger if exists trg_journal_pricing_history on public.journals;
create trigger trg_journal_pricing_history
  after insert or update on public.journals
  for each row execute function public.log_journal_price_change();

-- 17e. Auto-set published_at when publishing a journal
create or replace function public.set_journal_published_at()
returns trigger
language plpgsql
as $$
begin
  if new.is_published = true and new.published_at is null then
    new.published_at = now();
  end if;
  return new;
end;
$$;

drop trigger if exists trg_journal_published_at on public.journals;
create trigger trg_journal_published_at
  before insert or update on public.journals
  for each row execute function public.set_journal_published_at();

-- 17f. Generic Audit Log Trigger (redacts secrets!)
create or replace function public.write_audit_log()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old jsonb;
  v_new jsonb;
  v_id  text;
  v_actor uuid;
  v_role text;
begin
  v_actor := public.current_profile_id();
  v_role := case
    when coalesce(auth.role(), '') = 'service_role' then 'service_role'
    when public.is_admin() then 'admin'
    when v_actor is not null then 'user'
    else 'system'
  end;

  if tg_op in ('UPDATE', 'DELETE') then
    v_old := to_jsonb(old) - 'password_hash' - 'razorpay_signature';
    v_id := old.id::text;
  end if;
  if tg_op in ('INSERT', 'UPDATE') then
    v_new := to_jsonb(new) - 'password_hash' - 'razorpay_signature';
    v_id := new.id::text;
  end if;

  insert into public.audit_logs (actor_id, actor_role, action, table_name, record_id, old_data, new_data)
  values (v_actor, v_role, tg_op, tg_table_name, v_id, v_old, v_new);

  return coalesce(new, old);
end;
$$;

drop trigger if exists trg_audit_profiles on public.profiles;
create trigger trg_audit_profiles after insert or update or delete on public.profiles
  for each row execute function public.write_audit_log();

drop trigger if exists trg_audit_categories on public.categories;
create trigger trg_audit_categories after insert or update or delete on public.categories
  for each row execute function public.write_audit_log();

drop trigger if exists trg_audit_journals on public.journals;
create trigger trg_audit_journals after insert or update or delete on public.journals
  for each row execute function public.write_audit_log();

drop trigger if exists trg_audit_journal_files on public.journal_files;
create trigger trg_audit_journal_files after insert or update or delete on public.journal_files
  for each row execute function public.write_audit_log();

drop trigger if exists trg_audit_plans on public.subscription_plans;
create trigger trg_audit_plans after insert or update or delete on public.subscription_plans
  for each row execute function public.write_audit_log();

drop trigger if exists trg_audit_payments on public.payments;
create trigger trg_audit_payments after insert or update or delete on public.payments
  for each row execute function public.write_audit_log();

drop trigger if exists trg_audit_access on public.user_journal_access;
create trigger trg_audit_access after insert or update or delete on public.user_journal_access
  for each row execute function public.write_audit_log();

drop trigger if exists trg_audit_subscriptions on public.subscriptions;
create trigger trg_audit_subscriptions after insert or update or delete on public.subscriptions
  for each row execute function public.write_audit_log();

-- 17g. Enforce append-only immutability on audit_logs & pricing history
create or replace function public.prevent_immutable_mutation()
returns trigger
language plpgsql
as $$
begin
  raise exception '% is append-only and cannot be modified or deleted.', tg_table_name;
end;
$$;

drop trigger if exists trg_audit_logs_immutable on public.audit_logs;
create trigger trg_audit_logs_immutable
  before update or delete on public.audit_logs
  for each row execute function public.prevent_immutable_mutation();

drop trigger if exists trg_pricing_history_immutable on public.journal_pricing_history;
create trigger trg_pricing_history_immutable
  before update or delete on public.journal_pricing_history
  for each row execute function public.prevent_immutable_mutation();

-- =============================================================================
-- 18. VIEWS (Purchase History & Revenue Summary)
-- =============================================================================

-- security_invoker = true ensures caller's RLS applies on underlying tables!
create or replace view public.purchase_history
with (security_invoker = true) as
select
  p.id as payment_id,
  p.user_id,
  p.payment_type,
  p.razorpay_order_id,
  p.razorpay_payment_id,
  p.receipt_no,
  (p.amount_paise::numeric / 100.0) as amount_inr,
  p.currency,
  p.status,
  p.is_verified,
  p.mode,
  p.created_at as purchased_at,
  j.id as journal_id,
  j.title as journal_title,
  j.slug as journal_slug,
  j.volume,
  j.issue,
  j.issn,
  sp.id as plan_id,
  sp.name as plan_name,
  sp.duration_days,
  uja.granted_via,
  uja.expires_at as access_expires_at,
  uja.revoked_at as access_revoked_at
from public.payments p
left join public.journals j on j.id = p.journal_id
left join public.subscription_plans sp on sp.id = p.plan_id
left join public.user_journal_access uja on uja.payment_id = p.id;

create or replace view public.admin_revenue_summary
with (security_invoker = true) as
select
  date_trunc('month', p.created_at)::date as month,
  p.payment_type,
  count(*) filter (where p.status = 'paid' and p.is_verified) as paid_orders,
  count(*) filter (where p.status = 'failed') as failed_orders,
  coalesce(sum(p.amount_paise) filter (where p.status = 'paid' and p.is_verified), 0) / 100.0 as revenue_inr
from public.payments p
group by 1, 2
order by 1 desc, 2;

-- =============================================================================
-- 19. ROW LEVEL SECURITY (RLS) POLICIES
-- =============================================================================

alter table public.profiles                 enable row level security;
alter table public.categories               enable row level security;
alter table public.journals                 enable row level security;
alter table public.journal_toc_items        enable row level security;
alter table public.journal_files            enable row level security;
alter table public.journal_pricing_history  enable row level security;
alter table public.subscription_plans       enable row level security;
alter table public.payments                 enable row level security;
alter table public.payment_webhook_events   enable row level security;
alter table public.user_journal_access      enable row level security;
alter table public.subscriptions            enable row level security;
alter table public.reading_logs             enable row level security;
alter table public.reader_sessions          enable row level security;
alter table public.contact_messages         enable row level security;
alter table public.newsletter_subscribers   enable row level security;
alter table public.audit_logs               enable row level security;

-- ── Profiles ──
drop policy if exists "Users view own profile" on public.profiles;
create policy "Users view own profile" on public.profiles
  for select using (id = public.current_profile_id() or public.is_admin());

drop policy if exists "Users update own profile" on public.profiles;
create policy "Users update own profile" on public.profiles
  for update using (id = public.current_profile_id())
  with check (id = public.current_profile_id());

drop policy if exists "Admins manage all profiles" on public.profiles;
create policy "Admins manage all profiles" on public.profiles
  for all using (public.is_admin()) with check (public.is_admin());

-- ── Categories ──
drop policy if exists "Public view active categories" on public.categories;
create policy "Public view active categories" on public.categories
  for select using (is_active = true or public.is_admin());

drop policy if exists "Admins manage categories" on public.categories;
create policy "Admins manage categories" on public.categories
  for all using (public.is_admin()) with check (public.is_admin());

-- ── Journals ──
drop policy if exists "Public view published journals" on public.journals;
create policy "Public view published journals" on public.journals
  for select using (is_published = true or public.is_admin());

drop policy if exists "Admins manage journals" on public.journals;
create policy "Admins manage journals" on public.journals
  for all using (public.is_admin()) with check (public.is_admin());

-- ── Journal TOC (Free Public Index / Preview) ──
drop policy if exists "Public view TOC of published journals" on public.journal_toc_items;
create policy "Public view TOC of published journals" on public.journal_toc_items
  for select using (
    exists (
      select 1 from public.journals j
      where j.id = journal_id and (j.is_published = true or public.is_admin())
    )
  );

drop policy if exists "Admins manage journal TOC" on public.journal_toc_items;
create policy "Admins manage journal TOC" on public.journal_toc_items
  for all using (public.is_admin()) with check (public.is_admin());

-- ── Journal Files (STRICT: full_pdf metadata only for purchasers or admins!) ──
drop policy if exists "View public assets or entitled PDFs" on public.journal_files;
create policy "View public assets or entitled PDFs" on public.journal_files
  for select using (
    public.is_admin()
    or (
      file_kind in ('cover_image', 'preview_image', 'preview_pdf')
      and is_active = true
      and exists (select 1 from public.journals j where j.id = journal_id and j.is_published = true)
    )
    or (
      file_kind = 'full_pdf'
      and is_active = true
      and public.has_journal_access(journal_id)
    )
  );

drop policy if exists "Admins manage journal files" on public.journal_files;
create policy "Admins manage journal files" on public.journal_files
  for all using (public.is_admin()) with check (public.is_admin());

-- ── Pricing History (Admin read-only) ──
drop policy if exists "Admins view pricing history" on public.journal_pricing_history;
create policy "Admins view pricing history" on public.journal_pricing_history
  for select using (public.is_admin());

-- ── Subscription Plans ──
drop policy if exists "Public view active subscription plans" on public.subscription_plans;
create policy "Public view active subscription plans" on public.subscription_plans
  for select using (is_active = true or public.is_admin());

drop policy if exists "Admins manage subscription plans" on public.subscription_plans;
create policy "Admins manage subscription plans" on public.subscription_plans
  for all using (public.is_admin()) with check (public.is_admin());

-- ── Payments (Users view own; only service_role/admin writes) ──
drop policy if exists "Users view own payments" on public.payments;
create policy "Users view own payments" on public.payments
  for select using (user_id = public.current_profile_id() or public.is_admin());

drop policy if exists "Admins manage payments" on public.payments;
create policy "Admins manage payments" on public.payments
  for all using (public.is_admin()) with check (public.is_admin());

-- ── Webhook Events (Admin read-only; backend service_role writes) ──
drop policy if exists "Admins view webhook events" on public.payment_webhook_events;
create policy "Admins view webhook events" on public.payment_webhook_events
  for select using (public.is_admin());

-- ── User Journal Access ──
drop policy if exists "Users view own journal access" on public.user_journal_access;
create policy "Users view own journal access" on public.user_journal_access
  for select using (user_id = public.current_profile_id() or public.is_admin());

drop policy if exists "Admins manage journal access" on public.user_journal_access;
create policy "Admins manage journal access" on public.user_journal_access
  for all using (public.is_admin()) with check (public.is_admin());

-- ── Subscriptions ──
drop policy if exists "Users view own subscriptions" on public.subscriptions;
create policy "Users view own subscriptions" on public.subscriptions
  for select using (user_id = public.current_profile_id() or public.is_admin());

drop policy if exists "Admins manage subscriptions" on public.subscriptions;
create policy "Admins manage subscriptions" on public.subscriptions
  for all using (public.is_admin()) with check (public.is_admin());

-- ── Reading Logs ──
drop policy if exists "Users view own reading logs" on public.reading_logs;
create policy "Users view own reading logs" on public.reading_logs
  for select using (user_id = public.current_profile_id() or public.is_admin());

drop policy if exists "Users upsert own reading logs" on public.reading_logs;
create policy "Users upsert own reading logs" on public.reading_logs
  for insert with check (
    user_id = public.current_profile_id()
    and public.has_journal_access(journal_id)
  );

drop policy if exists "Users update own reading logs" on public.reading_logs;
create policy "Users update own reading logs" on public.reading_logs
  for update using (user_id = public.current_profile_id())
  with check (user_id = public.current_profile_id());

-- ── Reader Sessions ──
drop policy if exists "Users view own reader sessions" on public.reader_sessions;
create policy "Users view own reader sessions" on public.reader_sessions
  for select using (user_id = public.current_profile_id() or public.is_admin());

drop policy if exists "Admins manage reader sessions" on public.reader_sessions;
create policy "Admins manage reader sessions" on public.reader_sessions
  for all using (public.is_admin()) with check (public.is_admin());

-- ── Contact Messages & Newsletter ──
drop policy if exists "Anyone submit contact message" on public.contact_messages;
create policy "Anyone submit contact message" on public.contact_messages
  for insert with check (true);

drop policy if exists "Admins manage contact messages" on public.contact_messages;
create policy "Admins manage contact messages" on public.contact_messages
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Anyone subscribe newsletter" on public.newsletter_subscribers;
create policy "Anyone subscribe newsletter" on public.newsletter_subscribers
  for insert with check (true);

drop policy if exists "Admins manage newsletter" on public.newsletter_subscribers;
create policy "Admins manage newsletter" on public.newsletter_subscribers
  for all using (public.is_admin()) with check (public.is_admin());

-- ── Audit Logs (Admins READ-ONLY; append-only via triggers/service_role) ──
drop policy if exists "Admins read audit logs" on public.audit_logs;
create policy "Admins read audit logs" on public.audit_logs
  for select using (public.is_admin());

-- =============================================================================
-- 20. SECURE SUPABASE STORAGE BUCKETS & POLICIES
-- =============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('journal-pdfs', 'journal-pdfs', false, 52428800, array['application/pdf']),
  ('journal-covers', 'journal-covers', true, 10485760, array['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml']),
  ('journal-assets', 'journal-assets', true, 15728640, array['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml', 'application/pdf'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- PRIVATE PDF bucket: NO public access! Only admins or entitled buyers/subscribers
drop policy if exists "Entitled users read private PDFs" on storage.objects;
create policy "Entitled users read private PDFs" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'journal-pdfs'
    and (
      public.is_admin()
      or exists (
        select 1
        from public.journal_files jf
        where jf.bucket_id = 'journal-pdfs'
          and jf.object_path = storage.objects.name
          and jf.is_active = true
          and public.has_journal_access(jf.journal_id)
      )
    )
  );

drop policy if exists "Admins upload private PDFs" on storage.objects;
create policy "Admins upload private PDFs" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'journal-pdfs' and public.is_admin());

drop policy if exists "Admins update private PDFs" on storage.objects;
create policy "Admins update private PDFs" on storage.objects
  for update to authenticated
  using (bucket_id = 'journal-pdfs' and public.is_admin())
  with check (bucket_id = 'journal-pdfs' and public.is_admin());

drop policy if exists "Admins delete private PDFs" on storage.objects;
create policy "Admins delete private PDFs" on storage.objects
  for delete to authenticated
  using (bucket_id = 'journal-pdfs' and public.is_admin());

-- PUBLIC covers & preview assets buckets: anyone can read; only admins write
drop policy if exists "Public read journal covers and assets" on storage.objects;
create policy "Public read journal covers and assets" on storage.objects
  for select
  using (bucket_id in ('journal-covers', 'journal-assets'));

drop policy if exists "Admins manage journal covers and assets" on storage.objects;
create policy "Admins manage journal covers and assets" on storage.objects
  for all to authenticated
  using (bucket_id in ('journal-covers', 'journal-assets') and public.is_admin())
  with check (bucket_id in ('journal-covers', 'journal-assets') and public.is_admin());

-- =============================================================================
-- 21. ROLE-BASED PERMISSIONS (GRANT / REVOKE & Column-Level Security)
-- =============================================================================

-- Never allow browser anon/authenticated roles to read secret columns
revoke select (password_hash) on public.profiles from anon, authenticated;
revoke select (full_pdf_path, preview_pdf_path) on public.journals from anon, authenticated;
revoke select (razorpay_signature) on public.payments from anon, authenticated;

-- Never allow browser roles to mutate immutable ledgers
revoke insert, update, delete, truncate on public.audit_logs from anon, authenticated;
revoke insert, update, delete, truncate on public.journal_pricing_history from anon, authenticated;
revoke insert, update, delete, truncate on public.payment_webhook_events from anon, authenticated;

-- Restrict privileged views
revoke all on public.admin_revenue_summary from anon;
grant select on public.purchase_history to authenticated;

-- Restrict sensitive SECURITY DEFINER RPCs to trusted backend service_role ONLY
revoke execute on function public.activate_verified_payment(text, text, text) from public, anon, authenticated;
grant execute on function public.activate_verified_payment(text, text, text) to service_role;

revoke execute on function public.expire_stale_subscriptions() from public, anon, authenticated;
grant execute on function public.expire_stale_subscriptions() to service_role;

-- Allow RLS-aware helpers inside policies & RPC calls
grant execute on function public.current_profile_id() to authenticated;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.has_active_subscription(uuid) to authenticated;
grant execute on function public.has_journal_access(uuid, uuid) to authenticated;

-- Ensure anon gets only public catalog read + contact/newsletter insert
revoke insert, update, delete on public.journals from anon;
revoke insert, update, delete on public.categories from anon;
revoke insert, update, delete on public.journal_toc_items from anon;
revoke insert, update, delete on public.payments from anon;
revoke insert, update, delete on public.user_journal_access from anon;
revoke insert, update, delete on public.subscriptions from anon;
