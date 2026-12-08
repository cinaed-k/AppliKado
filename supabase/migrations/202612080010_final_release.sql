begin;
-- Preserve existing aggregate keys; add genuine Manila-day analytics.
create or replace function public.ak_editor_metrics() returns jsonb language plpgsql security definer set search_path='' as $$
begin
 if not ak_private.is_editor() then raise exception 'Editor access required'; end if;
 return jsonb_build_object('member_views',(select count(*) from public.ak_listing_views),'saved',(select count(*) from public.ak_saved),'students',(select count(*) from public.ak_profiles where role='student'),'applications',(select count(*) from public.ak_submissions where kind='Practice application'),
 'daily_views',(select jsonb_agg(jsonb_build_object('day',d.day,'count',coalesce(v.n,0)) order by d.day) from (select ((now() at time zone 'Asia/Manila')::date-i) as day from generate_series(0,13) i) d left join (select viewed_on,count(*) n from public.ak_listing_views where viewed_on >= (now() at time zone 'Asia/Manila')::date-13 group by viewed_on) v on v.viewed_on=d.day));
end $$;
revoke all on function public.ak_editor_metrics() from public,anon,authenticated;
grant execute on function public.ak_editor_metrics() to authenticated;

-- Opt-in, per-device subscriptions. No public access to endpoints or encryption keys.
create table if not exists public.ak_push_devices(
 endpoint text primary key check(length(endpoint) between 20 and 1500), user_id uuid not null references auth.users(id) on delete cascade,
 p256dh text not null check(p256dh ~ '^[A-Za-z0-9_-]{87}$'), auth_key text not null check(auth_key ~ '^[A-Za-z0-9_-]{22}$'),
 subscribed_at timestamptz not null default now(), last_checked_at timestamptz not null default '-infinity'
);
create index if not exists ak_push_user on public.ak_push_devices(user_id);
create table if not exists public.ak_push_receipts(endpoint text not null references public.ak_push_devices(endpoint) on delete cascade, event_key text not null, claimed_at timestamptz not null default now(), primary key(endpoint,event_key));
alter table public.ak_push_devices enable row level security;
alter table public.ak_push_receipts enable row level security;
revoke all on public.ak_push_devices,public.ak_push_receipts from public,anon,authenticated;
grant select,delete on public.ak_push_devices to service_role;
-- No new push for old review states until an editor actually changes status.
alter table public.ak_submissions add column if not exists push_status_changed_at timestamptz;
create or replace function ak_private.push_status_stamp() returns trigger language plpgsql set search_path='' as $$begin if new.status is distinct from old.status then new.push_status_changed_at=now(); else new.push_status_changed_at=old.push_status_changed_at; end if; return new; end $$;
drop trigger if exists ak_push_status_stamp on public.ak_submissions;
create trigger ak_push_status_stamp before update on public.ak_submissions for each row execute function ak_private.push_status_stamp();
create or replace function public.ak_push_register(p_endpoint text,p_p256dh text,p_auth text) returns void language plpgsql security definer set search_path='' as $$
begin
 if not ak_private.active_account() then raise exception 'Active account required'; end if;
 if p_endpoint is null or length(p_endpoint)>1500 or p_endpoint !~ '^https://(fcm\.googleapis\.com|[a-z0-9-]+\.push\.services\.mozilla\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)*notify\.windows\.com)/[^[:space:]#]+$' then raise exception 'Unsupported browser push endpoint'; end if;
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text,0));
 if not exists(select 1 from public.ak_push_devices where endpoint=p_endpoint and user_id=auth.uid()) and (select count(*) from public.ak_push_devices where user_id=auth.uid())>=5 then raise exception 'Five-device limit reached. Remove an existing device first.'; end if;
 insert into public.ak_push_devices(endpoint,user_id,p256dh,auth_key) values(p_endpoint,auth.uid(),p_p256dh,p_auth)
 on conflict(endpoint) do update set p256dh=excluded.p256dh,auth_key=excluded.auth_key where ak_push_devices.user_id=auth.uid();
 if not found then raise exception 'This browser subscription belongs to a different account'; end if;
end $$;
create or replace function public.ak_push_remove(p_endpoint text) returns void language sql security definer set search_path='' as $$delete from public.ak_push_devices where endpoint=p_endpoint and user_id=auth.uid()$$;
create or replace function public.ak_push_status(p_endpoint text) returns boolean language sql stable security definer set search_path='' as $$select exists(select 1 from public.ak_push_devices where endpoint=p_endpoint and user_id=auth.uid())$$;
create or replace function public.ak_push_remove_all() returns void language sql security definer set search_path='' as $$delete from public.ak_push_devices where user_id=auth.uid()$$;
revoke all on function public.ak_push_remove_all() from public,anon,authenticated;
grant execute on function public.ak_push_remove_all() to authenticated;
revoke all on function public.ak_push_register(text,text,text),public.ak_push_remove(text),public.ak_push_status(text) from public,anon,authenticated;
grant execute on function public.ak_push_register(text,text,text),public.ak_push_remove(text),public.ak_push_status(text) to authenticated;
-- Claim each event once before sending. Failed/ambiguous sends are not automatically resent.
-- Check at most 100 devices per invocation, oldest first; inactive accounts are excluded.
create or replace function public.ak_push_claim() returns table(endpoint text,p256dh text,auth_key text,event_count integer) language plpgsql security definer set search_path='' as $$
declare d record; cnt integer; today date := (now() at time zone 'Asia/Manila')::date;
begin
 for d in select p.* from public.ak_push_devices p join public.ak_profiles u on u.id=p.user_id and u.active where p.last_checked_at < now()-interval '10 minutes' order by p.last_checked_at,p.endpoint limit 100 for update of p skip locked loop
  update public.ak_push_devices p set last_checked_at=now() where p.endpoint=d.endpoint;
  with events as (
   select 'deadline:'||o.id||':'||o.deadline::text as k from public.ak_saved s join public.ak_opportunities o on o.id=s.listing_id where s.user_id=d.user_id and o.status='published' and o.trashed_at is null and (o.publish_at is null or o.publish_at<=now()) and o.deadline between today and today+3
   union
   select 'review:'||s.id::text||':'||s.status||':'||s.push_status_changed_at::text from public.ak_submissions s where s.user_id=d.user_id and s.kind='Practice application' and s.status<>'Pending' and s.push_status_changed_at>=greatest(d.subscribed_at,now()-interval '7 days')
   union
   select 'match:'||o.id from public.ak_opportunities o join public.ak_profiles u on u.id=d.user_id where o.category=any(u.interests) and o.status='published' and o.trashed_at is null and (o.publish_at is null or o.publish_at<=now()) and o.deadline>=today and greatest(o.created_at,coalesce(o.publish_at,o.created_at))>=greatest(d.subscribed_at,now()-interval '7 days')
  ), claimed as (insert into public.ak_push_receipts(endpoint,event_key) select d.endpoint,e.k from events e on conflict do nothing returning 1)
  select count(*)::integer into cnt from claimed;
  if cnt>0 then endpoint:=d.endpoint;p256dh:=d.p256dh;auth_key:=d.auth_key;event_count:=cnt;return next;end if;
 end loop;
end $$;
revoke all on function public.ak_push_claim() from public,anon,authenticated;
grant execute on function public.ak_push_claim() to service_role;
commit;
