-- 1. Create categories table
create table categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null default auth.uid(),
  label text not null,
  created_at timestamp with time zone default now()
);

-- Indexes
create index categories_user_id_idx on categories(user_id);

-- No duplicate category labels per user
alter table categories add constraint categories_user_label_unique unique (user_id, label);

-- Enable RLS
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

-- 2. Add category_id to videos table
alter table videos add column category_id uuid references categories(id) on delete set null;

-- 3. Data Migration: Create "Other" category for all users who have videos and assign their videos to it
DO $$
DECLARE
  rec RECORD;
  new_cat_id uuid;
BEGIN
  FOR rec IN (SELECT DISTINCT user_id FROM videos)
  LOOP
    -- Insert 'Other' category and get its ID
    INSERT INTO categories (user_id, label)
    VALUES (rec.user_id, 'Other')
    RETURNING id INTO new_cat_id;

    -- Update all videos for this user to have this category
    UPDATE videos SET category_id = new_cat_id WHERE user_id = rec.user_id;
  END LOOP;
END $$;

-- 4. Drop tags table
drop table if exists tags cascade;
