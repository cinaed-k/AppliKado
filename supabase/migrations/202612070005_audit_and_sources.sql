-- Run after 001–004. No data reset. Administrator promotion is a dashboard SQL owner action only.
begin;
alter table public.ak_profiles add column if not exists is_admin boolean not null default false;
create or replace function ak_private.is_admin() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.ak_profiles where id=(select auth.uid()) and active and role='editor' and is_admin)
$$;
revoke all on function ak_private.is_admin() from public,anon,authenticated;
grant execute on function ak_private.is_admin() to authenticated;
-- Keep existing editors able to manage content. Only designated administrators can change roles or activation.
drop policy if exists ak_manage_others on public.ak_profiles;
create policy ak_manage_others on public.ak_profiles for update to authenticated
 using(id<>(select auth.uid()) and not is_admin and (select ak_private.is_admin()))
 with check(id<>(select auth.uid()) and not is_admin and (select ak_private.is_admin()));
revoke update on public.ak_profiles from authenticated;
grant update(role,active) on public.ak_profiles to authenticated;
revoke update(is_admin) on public.ak_profiles from authenticated,anon;
alter table public.ak_opportunities add column if not exists source_url text not null default '' check(length(source_url)<=1000 and (source_url='' or source_url ~ '^https://[^[:space:]]+$')),
 add column if not exists source_checked_at timestamptz;
-- Source checks are editorial attestations, not proof that a fictional opportunity is real.
-- Optional approval workflow: ordinary direct publishing remains available unless a draft is submitted for review.
alter table public.ak_opportunities add column if not exists review_state text not null default 'none' check(review_state in ('none','requested','approved','changes_requested'));
create or replace function ak_private.enforce_listing_review() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null then return new; end if;
 if new.review_state in ('requested','changes_requested') and new.status<>'draft' then raise exception 'This listing needs approval before publishing'; end if;
 if not ak_private.is_admin() then
   if TG_OP='INSERT' then
     if new.review_state not in ('none','requested') then raise exception 'Administrator approval required'; end if;
   elsif new.review_state is distinct from old.review_state then
     if new.review_state<>'requested' then raise exception 'Administrator approval required'; end if;
   end if;
 end if;
 return new;
end $$;
revoke all on function ak_private.enforce_listing_review() from public,anon,authenticated;
drop trigger if exists ak_listing_review_guard on public.ak_opportunities;
create trigger ak_listing_review_guard before insert or update on public.ak_opportunities for each row execute function ak_private.enforce_listing_review();
create index if not exists ak_visible_schedule on public.ak_opportunities(status,publish_at,deadline) where trashed_at is null;
create index if not exists ak_submissions_user_date on public.ak_submissions(user_id,date desc);
create index if not exists ak_history_listing on public.ak_listing_history(listing_id,id desc);
commit;
-- After success, use a SEPARATE SQL query as project owner to designate your existing editor:
-- update public.ak_profiles set is_admin=true where id='YOUR-EDITOR-UUID' and role='editor';
