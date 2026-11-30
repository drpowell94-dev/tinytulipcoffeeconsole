-- Addresses that unsubscribed from campaign emails. Written by the email-unsubscribe
-- function and read by send-campaign-email, both with the service role. Row-level
-- security with no policies: the browser's public key can't read or change it.
create table if not exists public.email_unsubscribes (
  email text primary key,
  created_at timestamptz not null default now()
);

alter table public.email_unsubscribes enable row level security;
