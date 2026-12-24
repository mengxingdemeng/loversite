-- LoverSite 001_init.sql
-- 在 Supabase SQL Editor 中整段执行；可重复执行（幂等）。

create extension if not exists pgcrypto;

-- 1) 成员白名单：只允许已秋、忽晚两个账号读私密内容
create table if not exists public.members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.members enable row level security;
revoke all on table public.members from anon, authenticated;

create or replace function public.is_member()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.members m where m.user_id = auth.uid());
$$;

revoke all on function public.is_member() from public;
grant execute on function public.is_member() to anon, authenticated;

-- 2) 内容表：公开存 payload 明文，私密存整个 JSON 的 AES-GCM 密文
create table if not exists public.entries (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  visibility text not null check (visibility in ('public', 'private')),
  payload jsonb,
  ciphertext text,
  iv text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint entries_content_check check (
    (visibility = 'public' and payload is not null and ciphertext is null and iv is null)
    or
    (visibility = 'private' and payload is null and ciphertext is not null and iv is not null)
  )
);

create index if not exists entries_visibility_created_idx
  on public.entries (visibility, created_at desc);
create index if not exists entries_author_idx
  on public.entries (author_id);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists entries_set_updated_at on public.entries;
create trigger entries_set_updated_at
before update on public.entries
for each row execute function public.set_updated_at();

alter table public.entries enable row level security;

revoke all on table public.entries from anon, authenticated;
grant select on table public.entries to anon, authenticated;
grant insert, update, delete on table public.entries to authenticated;

drop policy if exists entries_select_public_or_member on public.entries;
create policy entries_select_public_or_member
on public.entries for select
to anon, authenticated
using (visibility = 'public' or public.is_member());

drop policy if exists entries_insert_own on public.entries;
create policy entries_insert_own
on public.entries for insert
to authenticated
with check (author_id = auth.uid() and public.is_member());

drop policy if exists entries_update_own on public.entries;
create policy entries_update_own
on public.entries for update
to authenticated
using (author_id = auth.uid() and public.is_member())
with check (author_id = auth.uid() and public.is_member());

drop policy if exists entries_delete_own on public.entries;
create policy entries_delete_own
on public.entries for delete
to authenticated
using (author_id = auth.uid() and public.is_member());

-- 3) 密钥盐值：不是秘密；只允许成员读取
create table if not exists public.vault_meta (
  id int primary key check (id = 1),
  salt text not null,
  key_version int not null default 1,
  updated_at timestamptz not null default now()
);

alter table public.vault_meta enable row level security;
revoke all on table public.vault_meta from anon, authenticated;
grant select on table public.vault_meta to authenticated;

drop policy if exists vault_meta_read_member on public.vault_meta;
create policy vault_meta_read_member
on public.vault_meta for select
to authenticated
using (public.is_member());

insert into public.vault_meta (id, salt)
values (1, encode(gen_random_bytes(16), 'base64'))
on conflict (id) do nothing;

-- 4) Storage buckets
insert into storage.buckets (id, name, public)
values ('private-photos', 'private-photos', false)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('public-photos', 'public-photos', true)
on conflict (id) do nothing;

-- 私密图片：只允许成员读写
drop policy if exists private_photos_select_member on storage.objects;
create policy private_photos_select_member
on storage.objects for select
to authenticated
using (bucket_id = 'private-photos' and public.is_member());

drop policy if exists private_photos_insert_member on storage.objects;
create policy private_photos_insert_member
on storage.objects for insert
to authenticated
with check (bucket_id = 'private-photos' and public.is_member());

drop policy if exists private_photos_update_member on storage.objects;
create policy private_photos_update_member
on storage.objects for update
to authenticated
using (bucket_id = 'private-photos' and public.is_member())
with check (bucket_id = 'private-photos' and public.is_member());

drop policy if exists private_photos_delete_member on storage.objects;
create policy private_photos_delete_member
on storage.objects for delete
to authenticated
using (bucket_id = 'private-photos' and public.is_member());

-- 公开图片：任何人可读，成员可写
drop policy if exists public_photos_select_all on storage.objects;
create policy public_photos_select_all
on storage.objects for select
to anon, authenticated
using (bucket_id = 'public-photos');

drop policy if exists public_photos_insert_member on storage.objects;
create policy public_photos_insert_member
on storage.objects for insert
to authenticated
with check (bucket_id = 'public-photos' and public.is_member());

drop policy if exists public_photos_update_member on storage.objects;
create policy public_photos_update_member
on storage.objects for update
to authenticated
using (bucket_id = 'public-photos' and public.is_member())
with check (bucket_id = 'public-photos' and public.is_member());

drop policy if exists public_photos_delete_member on storage.objects;
create policy public_photos_delete_member
on storage.objects for delete
to authenticated
using (bucket_id = 'public-photos' and public.is_member());