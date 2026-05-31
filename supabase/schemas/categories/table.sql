drop table if exists categories;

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
