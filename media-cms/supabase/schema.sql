-- Run this SQL in your Supabase Dashboard -> SQL Editor

-- 1. Create the media_items table
create table if not exists public.media_items (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text default '',
  media_type text not null check (media_type in ('image', 'video')),
  storage_path text not null,
  public_url text not null,
  mime_type text not null,
  file_size bigint not null default 0,
  album text not null default 'Uncategorized',
  tags text[] not null default '{}',
  user_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- Indexes for fast filtering & search
create index if not exists idx_media_items_created_at on public.media_items (created_at desc);
create index if not exists idx_media_items_album on public.media_items (album);
create index if not exists idx_media_items_media_type on public.media_items (media_type);
create index if not exists idx_media_items_tags on public.media_items using gin (tags);

-- 2. Enable Row Level Security (RLS) & Grants
alter table public.media_items enable row level security;

grant usage on schema public to anon, authenticated;
grant select on public.media_items to anon, authenticated;
grant insert, update, delete on public.media_items to authenticated;

drop policy if exists "Authenticated users can view media" on public.media_items;
drop policy if exists "Public can view media" on public.media_items;
drop policy if exists "Authenticated users can upload media" on public.media_items;
drop policy if exists "Authenticated users can update media" on public.media_items;
drop policy if exists "Authenticated users can delete media" on public.media_items;

-- Allow anyone (public site visitors + authenticated admins) to view media
create policy "Public can view media"
  on public.media_items for select
  to anon, authenticated
  using (true);

create policy "Authenticated users can upload media"
  on public.media_items for insert
  to authenticated
  with check (auth.uid() = user_id or user_id is null);

create policy "Authenticated users can update media"
  on public.media_items for update
  to authenticated
  using (true)
  with check (true);

create policy "Authenticated users can delete media"
  on public.media_items for delete
  to authenticated
  using (true);

-- 3. Create Storage Bucket for 'media'
insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do update set public = true;

-- Storage RLS Policies for the 'media' bucket
drop policy if exists "Public read access for media bucket" on storage.objects;
drop policy if exists "Authenticated users can upload to media bucket" on storage.objects;
drop policy if exists "Authenticated users can update media bucket" on storage.objects;
drop policy if exists "Authenticated users can delete from media bucket" on storage.objects;

create policy "Public read access for media bucket"
  on storage.objects for select
  to public
  using (bucket_id = 'media');

create policy "Authenticated users can upload to media bucket"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'media');

create policy "Authenticated users can update media bucket"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'media');

create policy "Authenticated users can delete from media bucket"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'media');
