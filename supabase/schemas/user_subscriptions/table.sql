create table user_subscriptions (
  id uuid primary key references auth.users not null,
  lemon_squeezy_customer_id text,
  lemon_squeezy_subscription_id text,
  subscription_status text default 'inactive',
  updated_at timestamp with time zone default now()
);
