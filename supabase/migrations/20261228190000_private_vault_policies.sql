create table if not exists public.hq (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null default '{}'::jsonb
);

alter table public.hq enable row level security;
grant select, insert, update, delete on public.hq to authenticated;

drop policy if exists divinity_sync_hq_select_own on public.hq;
create policy divinity_sync_hq_select_own
  on public.hq for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists divinity_sync_hq_insert_own on public.hq;
create policy divinity_sync_hq_insert_own
  on public.hq for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists divinity_sync_hq_update_own on public.hq;
create policy divinity_sync_hq_update_own
  on public.hq for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists divinity_sync_hq_delete_own on public.hq;
create policy divinity_sync_hq_delete_own
  on public.hq for delete to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists divinity_sync_hq_select_guard on public.hq;
create policy divinity_sync_hq_select_guard
  on public.hq as restrictive for select to anon, authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists divinity_sync_hq_insert_guard on public.hq;
create policy divinity_sync_hq_insert_guard
  on public.hq as restrictive for insert to anon, authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists divinity_sync_hq_update_guard on public.hq;
create policy divinity_sync_hq_update_guard
  on public.hq as restrictive for update to anon, authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists divinity_sync_hq_delete_guard on public.hq;
create policy divinity_sync_hq_delete_guard
  on public.hq as restrictive for delete to anon, authenticated
  using ((select auth.uid()) = user_id);

insert into storage.buckets (id, name, public)
values ('media', 'media', false)
on conflict (id) do update set public = false;

drop policy if exists divinity_sync_media_user_access on storage.objects;
create policy divinity_sync_media_user_access
  on storage.objects for all to authenticated
  using (
    bucket_id = 'media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists divinity_sync_media_user_guard on storage.objects;
create policy divinity_sync_media_user_guard
  on storage.objects as restrictive for all to anon, authenticated
  using (
    bucket_id = 'media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
