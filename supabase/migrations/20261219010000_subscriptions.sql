-- Phase 5: which plan each user is on.
-- Run once in Supabase: Dashboard > SQL Editor > New query > paste > Run.

-- One row per user who has started a Stripe checkout. No row = Free plan.
-- Only the Stripe webhook (src/app/api/stripe/webhook/route.ts) writes here,
-- using the secret key; users can only read their own row.
create table public.subscriptions (
  user_id uuid primary key references auth.users on delete cascade,
  plan text not null default 'free' check (plan in ('free', 'pro')),
  status text,                        -- Stripe's subscription status, e.g. "active", "canceled"
  stripe_customer_id text unique,     -- "cus_..."
  stripe_subscription_id text unique, -- "sub_..."
  updated_at timestamptz not null default now()
);

-- Logged-in users may read (never write). The webhook uses the secret key
-- (the service_role), which skips Row Level Security but still needs grants.
grant select on public.subscriptions to authenticated;
grant select, insert, update, delete on public.subscriptions to service_role;

alter table public.subscriptions enable row level security;

create policy "Users read own subscription" on public.subscriptions
  for select to authenticated using ((select auth.uid()) = user_id);
