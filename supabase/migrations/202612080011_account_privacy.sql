begin;
alter table public.ak_profiles add column if not exists deletion_pending boolean not null default false;
-- Only server-side deletion workflow can set deletion_pending; existing column grants do not allow clients to change it.
create or replace function ak_private.deletion_guard() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if old.deletion_pending and (new.active or new.role <> 'student' or new.is_admin or not new.deletion_pending) then
   raise exception 'Account deletion is pending. Contact the project owner.';
 end if;
 return new;
end $$;
drop trigger if exists ak_deletion_guard on public.ak_profiles;
create trigger ak_deletion_guard before update on public.ak_profiles for each row execute function ak_private.deletion_guard();
revoke all on function ak_private.deletion_guard() from public,anon,authenticated;

-- Read only the caller's records, including private tables; never expose notification endpoints or encryption keys.
create or replace function public.ak_export_my_data() returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid := auth.uid(); result jsonb;
begin
 if uid is null or not exists(select 1 from auth.users where id=uid) then raise exception 'Sign in required'; end if;
 select jsonb_build_object(
 'exported_at',now(), 'account',(select jsonb_build_object('id',id,'email',email,'created_at',created_at,'last_sign_in_at',last_sign_in_at) from auth.users where id=uid),
 'profile',(select to_jsonb(p) from public.ak_profiles p where id=uid),
 'saved_opportunities',coalesce((select jsonb_agg(to_jsonb(s)) from public.ak_saved s where user_id=uid),'[]'::jsonb),
 'submissions',coalesce((select jsonb_agg(to_jsonb(s) order by date) from public.ak_submissions s where user_id=uid),'[]'::jsonb),
 'application_progress',coalesce((select jsonb_agg(to_jsonb(t)) from public.ak_application_tracker t where user_id=uid),'[]'::jsonb),
 'listing_views',coalesce((select jsonb_agg(to_jsonb(v)) from public.ak_listing_views v where user_id=uid),'[]'::jsonb),
 'notification_devices',coalesce((select jsonb_agg(jsonb_build_object('subscribed_at',subscribed_at)) from public.ak_push_devices where user_id=uid),'[]'::jsonb),
 'editorial_activity',coalesce((select jsonb_agg(jsonb_build_object('listing_id',listing_id,'action',action,'occurred_at',occurred_at)) from public.ak_listing_history where actor=uid),'[]'::jsonb)
 ) into result;
 return result;
end $$;
revoke all on function public.ak_export_my_data() from public,anon,authenticated;
grant execute on function public.ak_export_my_data() to authenticated;

-- Only the trusted function may initiate deletion after fresh password verification.
-- Disable writes and push delivery before removing storage objects. A failed cleanup can be retried.
create or replace function public.ak_begin_account_deletion(p_user uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare p public.ak_profiles%rowtype;
begin
 select * into p from public.ak_profiles where id=p_user for update;
 if not found then raise exception 'Account profile unavailable'; end if;
 if p.role <> 'student' or p.is_admin then raise exception 'Editorial accounts require project-owner assistance before deletion'; end if;
 if exists(select 1 from storage.objects o where o.owner_id=p_user::text and not (o.bucket_id='ak-avatars' and o.name ~ ('^'||p_user::text||'/[0-9a-f-]{36}\.webp$'))) then
   raise exception 'Shared media requires project-owner review before account deletion';
 end if;
 update public.ak_profiles set active=false,deletion_pending=true where id=p_user;
 delete from public.ak_push_devices where user_id=p_user;
 return coalesce((select jsonb_agg(o.name) from storage.objects o where o.bucket_id='ak-avatars' and o.name ~ ('^'||p_user::text||'/[0-9a-f-]{36}\.webp$')),'[]'::jsonb);
end $$;
revoke all on function public.ak_begin_account_deletion(uuid) from public,anon,authenticated;
grant execute on function public.ak_begin_account_deletion(uuid) to service_role;

-- Keep shared content/revision history, remove its personal actor link on deletion.
create or replace function ak_private.anonymize_deleted_actor() returns trigger language plpgsql security definer set search_path='' as $$
begin
 update public.ak_listing_history set actor=null where actor=old.id;
 return old;
end $$;
revoke all on function ak_private.anonymize_deleted_actor() from public,anon,authenticated;
drop trigger if exists ak_anonymize_deleted_actor on auth.users;
create trigger ak_anonymize_deleted_actor before delete on auth.users for each row execute function ak_private.anonymize_deleted_actor();
commit;
