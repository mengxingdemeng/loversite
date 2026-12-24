-- LoverSite 002_photos.sql
-- 拍立得照片墙：公开照片直接存 public-photos，私密照片加密后存 private-photos。
-- 在 Supabase SQL Editor 中整段执行；可重复执行（幂等）。

create table if not exists public.photos (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  visibility text not null check (visibility in ('public', 'private')),
  caption text not null default '',
  storage_path text not null,
  width int,
  height int,
  taken_at date,
  created_at timestamptz not null default now()
);

create index if not exists photos_visibility_created_idx
  on public.photos (visibility, created_at desc);
create index if not exists photos_author_idx
  on public.photos (author_id);

alter table public.photos enable row level security;
revoke all on table public.photos from anon, authenticated;
grant select on table public.photos to anon, authenticated;
grant insert, update, delete on table public.photos to authenticated;

drop policy if exists photos_select_public_or_member on public.photos;
create policy photos_select_public_or_member
on public.photos for select
to anon, authenticated
using (visibility = 'public' or public.is_member());

drop policy if exists photos_insert_member on public.photos;
create policy photos_insert_member
on public.photos for insert
to authenticated
with check (author_id = auth.uid() and public.is_member());

drop policy if exists photos_update_own on public.photos;
create policy photos_update_own
on public.photos for update
to authenticated
using (author_id = auth.uid() and public.is_member())
with check (author_id = auth.uid() and public.is_member());

drop policy if exists photos_delete_own on public.photos;
create policy photos_delete_own
on public.photos for delete
to authenticated
using (author_id = auth.uid() and public.is_member());