-- ============================================================================
-- EduBucket — Skema PostgreSQL & Supabase Storage
-- Jalankan seluruh skrip ini melalui Supabase Dashboard -> SQL Editor -> New Query
-- ============================================================================

-- 1. Tabel Buckets (wadah penyimpanan logis per pengguna)
create table if not exists public.buckets (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  description text not null default '',
  access_level text not null default 'private' check (access_level in ('public-read', 'private')),
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  constraint buckets_user_name_unique unique (user_id, name)
);

-- 2. Tabel Folders (hierarki folder bertingkat di dalam bucket)
create table if not exists public.folders (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  bucket_id text not null references public.buckets(id) on delete cascade,
  parent_id text references public.folders(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);

-- 3. Tabel Files (metadata objek berkas yang merujuk ke Supabase Storage)
create table if not exists public.files (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  bucket_id text not null references public.buckets(id) on delete cascade,
  folder_id text references public.folders(id) on delete cascade,
  name text not null,
  mime_type text not null,
  size bigint not null default 0 check (size >= 0),
  extension text not null default '',
  storage_path text not null,
  created_at timestamptz not null default now()
);

-- 4. Indeks untuk mempercepat kueri direktori & pencarian
create index if not exists idx_buckets_user_id on public.buckets (user_id);
create index if not exists idx_folders_user_bucket on public.folders (user_id, bucket_id);
create index if not exists idx_folders_parent on public.folders (parent_id);
create index if not exists idx_files_user_bucket on public.files (user_id, bucket_id);
create index if not exists idx_files_folder on public.files (folder_id);

-- 4b. Pastikan foreign key user_id mengarah ke auth.users(id) jika tabel sudah ada sebelumnya
alter table public.buckets drop constraint if exists buckets_user_id_fkey;
alter table public.buckets
  add constraint buckets_user_id_fkey
  foreign key (user_id) references auth.users(id) on delete cascade;

alter table public.folders drop constraint if exists folders_user_id_fkey;
alter table public.folders
  add constraint folders_user_id_fkey
  foreign key (user_id) references auth.users(id) on delete cascade;

alter table public.files drop constraint if exists files_user_id_fkey;
alter table public.files
  add constraint files_user_id_fkey
  foreign key (user_id) references auth.users(id) on delete cascade;

-- 5. Hak akses tabel untuk pengguna terautentikasi & aktifkan Row Level Security (RLS)
grant usage on schema public to authenticated;
grant select, insert, update, delete on table public.buckets to authenticated;
grant select, insert, update, delete on table public.folders to authenticated;
grant select, insert, update, delete on table public.files to authenticated;

alter table public.buckets enable row level security;
alter table public.folders enable row level security;
alter table public.files enable row level security;

-- Kebijakan RLS untuk public.buckets
drop policy if exists "buckets_select_own" on public.buckets;
create policy "buckets_select_own"
  on public.buckets for select
  using (auth.uid() = user_id);

drop policy if exists "buckets_insert_own" on public.buckets;
create policy "buckets_insert_own"
  on public.buckets for insert
  with check (auth.uid() = user_id);

drop policy if exists "buckets_update_own" on public.buckets;
create policy "buckets_update_own"
  on public.buckets for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "buckets_delete_own" on public.buckets;
create policy "buckets_delete_own"
  on public.buckets for delete
  using (auth.uid() = user_id);

-- Kebijakan RLS untuk public.folders
drop policy if exists "folders_select_own" on public.folders;
create policy "folders_select_own"
  on public.folders for select
  using (auth.uid() = user_id);

drop policy if exists "folders_insert_own" on public.folders;
create policy "folders_insert_own"
  on public.folders for insert
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.buckets b
      where b.id = bucket_id and b.user_id = auth.uid()
    )
    and (
      parent_id is null
      or exists (
        select 1 from public.folders p
        where p.id = parent_id and p.user_id = auth.uid() and p.bucket_id = bucket_id
      )
    )
  );

drop policy if exists "folders_update_own" on public.folders;
create policy "folders_update_own"
  on public.folders for update
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.buckets b
      where b.id = bucket_id and b.user_id = auth.uid()
    )
    and (
      parent_id is null
      or exists (
        select 1 from public.folders p
        where p.id = parent_id and p.user_id = auth.uid() and p.bucket_id = bucket_id
      )
    )
  );

drop policy if exists "folders_delete_own" on public.folders;
create policy "folders_delete_own"
  on public.folders for delete
  using (auth.uid() = user_id);

-- Kebijakan RLS untuk public.files
drop policy if exists "files_select_own" on public.files;
create policy "files_select_own"
  on public.files for select
  using (auth.uid() = user_id);

drop policy if exists "files_insert_own" on public.files;
create policy "files_insert_own"
  on public.files for insert
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.buckets b
      where b.id = bucket_id and b.user_id = auth.uid()
    )
    and (
      folder_id is null
      or exists (
        select 1 from public.folders f
        where f.id = folder_id and f.user_id = auth.uid() and f.bucket_id = bucket_id
      )
    )
  );

drop policy if exists "files_update_own" on public.files;
create policy "files_update_own"
  on public.files for update
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.buckets b
      where b.id = bucket_id and b.user_id = auth.uid()
    )
    and (
      folder_id is null
      or exists (
        select 1 from public.folders f
        where f.id = folder_id and f.user_id = auth.uid() and f.bucket_id = bucket_id
      )
    )
  );

drop policy if exists "files_delete_own" on public.files;
create policy "files_delete_own"
  on public.files for delete
  using (auth.uid() = user_id);

-- 6. Bucket fisik Supabase Storage untuk seluruh berkas EduBucket (privat, dibatasi per user_id/)
insert into storage.buckets (id, name, public)
values ('edubucket-files', 'edubucket-files', false)
on conflict (id) do nothing;

drop policy if exists "edubucket_storage_select_own" on storage.objects;
create policy "edubucket_storage_select_own"
  on storage.objects for select
  using (
    bucket_id = 'edubucket-files'
    and auth.uid() is not null
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "edubucket_storage_insert_own" on storage.objects;
create policy "edubucket_storage_insert_own"
  on storage.objects for insert
  with check (
    bucket_id = 'edubucket-files'
    and auth.uid() is not null
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "edubucket_storage_update_own" on storage.objects;
create policy "edubucket_storage_update_own"
  on storage.objects for update
  using (
    bucket_id = 'edubucket-files'
    and auth.uid() is not null
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'edubucket-files'
    and auth.uid() is not null
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "edubucket_storage_delete_own" on storage.objects;
create policy "edubucket_storage_delete_own"
  on storage.objects for delete
  using (
    bucket_id = 'edubucket-files'
    and auth.uid() is not null
    and (storage.foldername(name))[1] = auth.uid()::text
  );
