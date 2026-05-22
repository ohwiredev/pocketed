alter table user_subscriptions enable row level security;

create policy "Users see own subscription"
  on user_subscriptions for select
  using (auth.uid() = id);
