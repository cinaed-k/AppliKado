-- Run after migrations 001–003. Additive, no seed reset.
begin;
alter table public.ak_opportunities add column if not exists trashed_at timestamptz, add column if not exists publish_at timestamptz;
alter table public.ak_profiles add column if not exists preferred_location text not null default '' check(length(preferred_location)<=160);
create or replace function public.ak_set_preferences(p_location text) returns void language plpgsql security definer set search_path='' as $$ begin
 if not ak_private.active_account() then raise exception 'Active account required'; end if;
 update public.ak_profiles set preferred_location=trim(coalesce(p_location,'')) where id=auth.uid(); end $$;
revoke all on function public.ak_set_preferences(text) from public,anon,authenticated;
grant execute on function public.ak_set_preferences(text) to authenticated;
drop policy if exists ak_public_catalog on public.ak_opportunities;
create policy ak_public_catalog on public.ak_opportunities for select to anon,authenticated using(status='published' and trashed_at is null and (publish_at is null or publish_at<=now()));
-- Editor RLS can still read drafts, so enforce public visibility in the public-facing client too.
create table if not exists public.ak_application_tracker(user_id uuid not null default auth.uid() references auth.users on delete cascade, submission_id uuid not null references public.ak_submissions on delete cascade, stage text not null check(stage in ('Applied','Under Review','Accepted','Rejected')), notes text not null default '' check(length(notes)<=1800), primary key(user_id,submission_id));
alter table public.ak_application_tracker enable row level security;
revoke all on public.ak_application_tracker from public,anon,authenticated;
grant select,insert,update,delete on public.ak_application_tracker to authenticated;
create policy ak_tracker_owner on public.ak_application_tracker for all to authenticated using(user_id=auth.uid() and ak_private.active_account()) with check(user_id=auth.uid() and ak_private.active_account() and exists(select 1 from public.ak_submissions s where s.id=submission_id and s.user_id=auth.uid() and s.kind='Practice application'));
create table if not exists public.ak_listing_history(id bigint generated always as identity primary key, listing_id text not null, actor uuid, action text not null, occurred_at timestamptz not null default now(), snapshot jsonb not null);
alter table public.ak_listing_history enable row level security;
revoke all on public.ak_listing_history from public,anon,authenticated;
grant select on public.ak_listing_history to authenticated;
create policy ak_history_read on public.ak_listing_history for select to authenticated using(ak_private.is_editor());
create or replace function ak_private.record_listing_history() returns trigger language plpgsql security definer set search_path='' as $$ begin
 if TG_OP='INSERT' then insert into public.ak_listing_history(listing_id,actor,action,snapshot) values(new.id,auth.uid(),TG_OP,to_jsonb(new));return new; end if;
 insert into public.ak_listing_history(listing_id,actor,action,snapshot) values(old.id,auth.uid(),TG_OP,to_jsonb(old));
 if TG_OP='DELETE' then return old; end if; return new; end $$;
revoke all on function ak_private.record_listing_history() from public,anon,authenticated;
create trigger ak_listing_history_trigger after insert or update or delete on public.ak_opportunities for each row execute function ak_private.record_listing_history();
-- One authenticated view per listing per Manila calendar day. No guest identity or tracking cookie.
create table if not exists public.ak_listing_views(user_id uuid not null default auth.uid() references auth.users on delete cascade, listing_id text not null references public.ak_opportunities on delete cascade, viewed_on date not null default (now() at time zone 'Asia/Manila')::date, primary key(user_id,listing_id,viewed_on));
alter table public.ak_listing_views enable row level security;
revoke all on public.ak_listing_views from public,anon,authenticated;
create or replace function public.ak_record_view(p_id text) returns void language plpgsql security definer set search_path='' as $$ begin
 if not ak_private.active_account() then return; end if;
 if exists(select 1 from public.ak_opportunities where id=p_id and status='published' and trashed_at is null and (publish_at is null or publish_at<=now())) then
 insert into public.ak_listing_views(user_id,listing_id) values(auth.uid(),p_id) on conflict do nothing; end if; end $$;
revoke all on function public.ak_record_view(text) from public,anon,authenticated;
grant execute on function public.ak_record_view(text) to authenticated;
-- Aggregate operational metrics only, no public access or fabricated view statistics.
create or replace function public.ak_editor_metrics() returns jsonb language plpgsql security definer set search_path='' as $$ begin
 if not ak_private.is_editor() then raise exception 'Editor access required'; end if;
 return jsonb_build_object('member_views',(select count(*) from public.ak_listing_views),'saved',(select count(*) from public.ak_saved),'students',(select count(*) from public.ak_profiles where role='student'),'applications',(select count(*) from public.ak_submissions where kind='Practice application')); end $$;
revoke all on function public.ak_editor_metrics() from public,anon,authenticated;
grant execute on function public.ak_editor_metrics() to authenticated;
-- Prevent submissions or saves for hidden listings even by editors who can read drafts.
drop policy ak_saved_insert on public.ak_saved;
create policy ak_saved_insert on public.ak_saved for insert to authenticated with check(user_id=auth.uid() and ak_private.active_account() and exists(select 1 from public.ak_opportunities o where o.id=listing_id and o.status='published' and o.trashed_at is null and (o.publish_at is null or o.publish_at<=now())));
drop policy ak_submit on public.ak_submissions;
create policy ak_submit on public.ak_submissions for insert to authenticated with check(user_id=auth.uid() and ak_private.active_account() and status='Pending' and ((kind='Contact message' and listing_id is null) or (kind='Practice application' and exists(select 1 from public.ak_opportunities o where o.id=listing_id and o.status='published' and o.title=ak_submissions.title and o.trashed_at is null and (o.publish_at is null or o.publish_at<=now()) and o.deadline >= (now() at time zone 'Asia/Manila')::date))));
alter table public.ak_profiles add column if not exists avatar_path text not null default '';
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('ak-avatars','ak-avatars',true,5242880,array['image/webp']) on conflict(id) do update set public=true,file_size_limit=5242880,allowed_mime_types=array['image/webp'];
create policy ak_avatar_upload on storage.objects for insert to authenticated with check(bucket_id='ak-avatars' and ak_private.active_account() and name ~ ('^'||auth.uid()::text||'/[0-9a-f-]{36}\.webp$'));
create or replace function public.ak_set_avatar(p_path text) returns void language plpgsql security definer set search_path='' as $$ begin
 if not ak_private.active_account() or p_path is null or p_path !~ ('^'||auth.uid()::text||'/[0-9a-f-]{36}\.webp$') then raise exception 'Invalid avatar'; end if;
 if not exists(select 1 from storage.objects where bucket_id='ak-avatars' and name=p_path) then raise exception 'Avatar not found'; end if;
 update public.ak_profiles set avatar_path=p_path where id=auth.uid(); end $$;
revoke all on function public.ak_set_avatar(text) from public,anon,authenticated;
grant execute on function public.ak_set_avatar(text) to authenticated;
commit;
