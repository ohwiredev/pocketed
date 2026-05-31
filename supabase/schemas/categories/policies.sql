alter table categories enable row level security;

create policy "Users can view their own categories"
  on categories for select
  using ( auth.uid() = user_id );

create policy "Users can insert their own categories"
  on categories for insert
  with check ( auth.uid() = user_id );

create policy "Users can update their own categories"
  on categories for update
  using ( auth.uid() = user_id )
  with check ( auth.uid() = user_id );

create policy "Users can delete their own categories"
  on categories for delete
  using ( auth.uid() = user_id );
