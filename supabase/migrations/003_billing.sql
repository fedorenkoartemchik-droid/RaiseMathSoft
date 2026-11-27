-- Billing: who has paid, through what, and until when. Run after 002 (Supabase > SQL editor). Safe to run twice.
--
-- Polar (the merchant of record) is the source of truth. Its webhooks reach POST /api/billing/webhook, which checks the
-- signature and calls the billing_* functions below with the service-role key. Nothing here can be written from the
-- browser: the tables have read policies only, and the functions can be called by the service role alone.
--
-- Plans: "free" (no row anywhere) and "pro", which comes either from a subscription (entitlements) or from a seat in an
-- accelerator cohort (cohorts + cohort_members). billing_plan() is the one place that decides which a user has.

-- 1. Subscriptions, one row per user (a user has at most one Raise Maths subscription).
create table if not exists public.entitlements (
  user_id uuid primary key references auth.users (id) on delete cascade,
  plan text not null default 'pro' check (plan in ('pro')),
  status text not null,                       -- Polar's subscription status: active, trialing, past_due, canceled, unpaid, incomplete…
  billing_interval text check (billing_interval in ('month', 'year')),
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  polar_customer_id text,
  polar_subscription_id text unique,
  source_modified_at timestamptz,             -- Polar's modified_at: an older webhook arriving late never overwrites a newer one
  updated_at timestamptz not null default now()
);

-- 2. Accelerator cohorts: one purchase buys `seats` founder seats until `expires_at`. Founders join with the code.
create table if not exists public.cohorts (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid references auth.users (id) on delete set null,
  name text not null check (char_length(name) between 1 and 80),
  seats int not null check (seats between 1 and 500),
  join_code text not null unique check (join_code ~ '^[A-Z0-9]{10}$'),
  expires_at timestamptz not null,
  polar_order_id text unique,
  created_at timestamptz not null default now()
);
create table if not exists public.cohort_members (
  cohort_id uuid not null references public.cohorts (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (cohort_id, user_id)
);
create index if not exists cohort_members_user on public.cohort_members (user_id);

-- 3. Every webhook Polar sent, minus personal data: the raw material for the revenue dashboard (MRR, churn, revenue by
--    plan). Keyed by the webhook id, so a redelivered webhook is stored once.
create table if not exists public.billing_events (
  id text primary key,
  type text not null,
  user_id uuid references auth.users (id) on delete set null,
  product text,                                -- pro_month, pro_year, cohort, or Polar's product id if unknown
  polar_customer_id text,
  polar_subscription_id text,
  polar_order_id text,
  status text,
  amount int,                                  -- minor units (cents), as Polar sends them
  currency text,
  occurred_at timestamptz,
  received_at timestamptz not null default now()
);
create index if not exists billing_events_type_time on public.billing_events (type, occurred_at);

-- 4. Where each user came from (utm_source etc. on their first visit), for "which outreach brought each customer".
create table if not exists public.attribution (
  user_id uuid primary key references auth.users (id) on delete cascade,
  source text check (char_length(source) <= 80),
  medium text check (char_length(medium) <= 80),
  campaign text check (char_length(campaign) <= 120),
  ref text check (char_length(ref) <= 120),
  first_seen_at timestamptz,
  created_at timestamptz not null default now()
);

-- Row-level security: a signed-in user can read their own rows and nothing else; nobody writes from the browser.
alter table public.entitlements enable row level security;
alter table public.cohorts enable row level security;
alter table public.cohort_members enable row level security;
alter table public.billing_events enable row level security;
alter table public.attribution enable row level security;

drop policy if exists "read own entitlement" on public.entitlements;
create policy "read own entitlement" on public.entitlements for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "owner reads own cohorts" on public.cohorts;
create policy "owner reads own cohorts" on public.cohorts for select to authenticated using ((select auth.uid()) = owner_user_id);
drop policy if exists "read own memberships" on public.cohort_members;
create policy "read own memberships" on public.cohort_members for select to authenticated using ((select auth.uid()) = user_id);
-- billing_events and attribution: no policies at all, so only the service role sees them.

revoke all on public.entitlements, public.cohorts, public.cohort_members, public.billing_events, public.attribution from anon;
revoke insert, update, delete on public.entitlements, public.cohorts, public.cohort_members, public.billing_events, public.attribution from authenticated;

-- 5. The plan a user has right now. Paid if: a subscription that is active, trialing or past due (Polar keeps retrying a
--    failed card for a while) and not past its period end by more than 3 days; or a seat in a cohort that hasn't expired.
create or replace function public.billing_plan(p_user uuid)
returns table (plan text, source text, period_end timestamptz, cancel_at_period_end boolean, cohort_name text)
language sql stable security definer set search_path = '' as $$
  with sub as (
    select e.current_period_end, e.cancel_at_period_end from public.entitlements e
    where e.user_id = p_user and e.status in ('active', 'trialing', 'past_due')
      and coalesce(e.current_period_end, 'infinity'::timestamptz) > now() - interval '3 days'
  ), seat as (
    select c.name, c.expires_at from public.cohort_members m join public.cohorts c on c.id = m.cohort_id
    where m.user_id = p_user and c.expires_at > now() order by c.expires_at desc limit 1
  )
  select 'pro', 'subscription', sub.current_period_end, sub.cancel_at_period_end, null::text from sub
  union all
  select 'pro', 'cohort', seat.expires_at, false, seat.name from seat where not exists (select 1 from sub)
  union all
  select 'free', null, null, false, null where not exists (select 1 from sub) and not exists (select 1 from seat)
$$;

-- 6. A subscription webhook. Ignores anything older than what is stored (webhooks can arrive out of order).
create or replace function public.billing_apply_subscription(
  p_user uuid, p_subscription text, p_customer text, p_status text, p_interval text,
  p_period_end timestamptz, p_cancel_at_period_end boolean, p_modified_at timestamptz
) returns void language plpgsql security definer set search_path = '' as $$
begin
  insert into public.entitlements as e (user_id, status, billing_interval, current_period_end, cancel_at_period_end,
    polar_customer_id, polar_subscription_id, source_modified_at, updated_at)
  values (p_user, p_status, p_interval, p_period_end, coalesce(p_cancel_at_period_end, false), p_customer, p_subscription, p_modified_at, now())
  on conflict (user_id) do update set
    status = excluded.status, billing_interval = excluded.billing_interval, current_period_end = excluded.current_period_end,
    cancel_at_period_end = excluded.cancel_at_period_end, polar_customer_id = excluded.polar_customer_id,
    polar_subscription_id = excluded.polar_subscription_id, source_modified_at = excluded.source_modified_at, updated_at = now()
  where e.source_modified_at is null or excluded.source_modified_at is null or excluded.source_modified_at >= e.source_modified_at
    -- a different subscription replacing a dead one always wins
    or e.polar_subscription_id is distinct from excluded.polar_subscription_id;
end $$;

-- 7. A paid cohort order: creates the cohort once (the order id is unique) and returns its join code.
create or replace function public.billing_create_cohort(
  p_owner uuid, p_order text, p_name text, p_seats int, p_expires_at timestamptz
) returns text language plpgsql security definer set search_path = '' as $$
declare v_code text;
begin
  select join_code into v_code from public.cohorts where polar_order_id = p_order;
  if v_code is not null then return v_code; end if;
  loop
    -- 10 random hex characters (40 bits); guessing is also capped by the per-user limit on /api/billing/redeem
    v_code := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10));
    exit when not exists (select 1 from public.cohorts where join_code = v_code);
  end loop;
  insert into public.cohorts (owner_user_id, name, seats, join_code, expires_at, polar_order_id)
  values (p_owner, left(coalesce(nullif(trim(p_name), ''), 'Cohort'), 80), p_seats, v_code, p_expires_at, p_order)
  on conflict (polar_order_id) do nothing;
  return (select join_code from public.cohorts where polar_order_id = p_order);
end $$;

-- 8. A refunded cohort order: its seats stop working now.
create or replace function public.billing_end_cohort(p_order text) returns void
language sql security definer set search_path = '' as $$
  update public.cohorts set expires_at = least(expires_at, now()) where polar_order_id = p_order
$$;

-- 9. A founder joins a cohort with its code. One join at a time per cohort, so two founders can't take the last seat.
create or replace function public.billing_join_cohort(p_user uuid, p_code text) returns text
language plpgsql security definer set search_path = '' as $$
declare c record;
begin
  select * into c from public.cohorts where join_code = upper(trim(p_code));
  if c.id is null then return 'not_found'; end if;
  if c.expires_at <= now() then return 'expired'; end if;
  if exists (select 1 from public.cohort_members where cohort_id = c.id and user_id = p_user) then return 'already_member'; end if;
  perform pg_advisory_xact_lock(hashtext('cohort:' || c.id::text));
  if (select count(*) from public.cohort_members where cohort_id = c.id) >= c.seats then return 'full'; end if;
  insert into public.cohort_members (cohort_id, user_id) values (c.id, p_user);
  return 'joined';
end $$;

-- 10. A webhook, stored once.
create or replace function public.billing_record_event(
  p_id text, p_type text, p_user uuid, p_product text, p_customer text, p_subscription text, p_order text,
  p_status text, p_amount int, p_currency text, p_occurred_at timestamptz
) returns boolean language plpgsql security definer set search_path = '' as $$
begin
  insert into public.billing_events (id, type, user_id, product, polar_customer_id, polar_subscription_id, polar_order_id, status, amount, currency, occurred_at)
  values (p_id, p_type, p_user, p_product, p_customer, p_subscription, p_order, p_status, p_amount, p_currency, p_occurred_at)
  on conflict (id) do nothing;
  return found;
end $$;

-- 11. First-touch attribution, written once per user.
create or replace function public.billing_record_attribution(
  p_user uuid, p_source text, p_medium text, p_campaign text, p_ref text, p_first_seen timestamptz
) returns void language sql security definer set search_path = '' as $$
  insert into public.attribution (user_id, source, medium, campaign, ref, first_seen_at)
  values (p_user, left(p_source, 80), left(p_medium, 80), left(p_campaign, 120), left(p_ref, 120), p_first_seen)
  on conflict (user_id) do nothing
$$;

-- 12. The cohorts a user bought, with their codes and how many seats are taken (for the buyer's account menu).
create or replace function public.billing_owned_cohorts(p_user uuid)
returns table (name text, join_code text, seats int, used int, expires_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select c.name, c.join_code, c.seats, (select count(*)::int from public.cohort_members m where m.cohort_id = c.id), c.expires_at
  from public.cohorts c where c.owner_user_id = p_user order by c.created_at desc limit 20
$$;

-- Only the server (service role) may call these.
do $$
declare f text;
begin
  foreach f in array array[
    'public.billing_plan(uuid)',
    'public.billing_apply_subscription(uuid, text, text, text, text, timestamptz, boolean, timestamptz)',
    'public.billing_create_cohort(uuid, text, text, int, timestamptz)',
    'public.billing_end_cohort(text)',
    'public.billing_join_cohort(uuid, text)',
    'public.billing_record_event(text, text, uuid, text, text, text, text, text, int, text, timestamptz)',
    'public.billing_record_attribution(uuid, text, text, text, text, timestamptz)',
    'public.billing_owned_cohorts(uuid)'
  ] loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end $$;
