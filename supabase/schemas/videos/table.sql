create table videos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null default auth.uid(),
  category_id uuid references categories(id) on delete set null,
  video_url text not null,
  title text not null,
  thumbnail_url text,
  platform text,
  aspect_ratio text,
  notes text,
  author text,
  created_at timestamp with time zone default now()
);
