begin;
create schema if not exists ak_private;
revoke all on schema ak_private from public;
grant usage on schema ak_private to authenticated;

create table public.ak_profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 name text not null check(length(trim(name)) between 1 and 160),
 role text not null default 'student' check(role in ('student','editor')),
 active boolean not null default true
);
create function ak_private.new_profile() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.ak_profiles(id,name) values(new.id,coalesce(nullif(left(trim(new.raw_user_meta_data->>'display_name'),160),''),'Student'));
 return new;
end $$;
create trigger ak_new_profile after insert on auth.users for each row execute function ak_private.new_profile();
insert into public.ak_profiles(id,name) select id,coalesce(nullif(left(trim(raw_user_meta_data->>'display_name'),160),''),'Student') from auth.users on conflict do nothing;
create function ak_private.active_account() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select from public.ak_profiles where id=(select auth.uid()) and active)
$$;
create function ak_private.is_editor() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select from public.ak_profiles where id=(select auth.uid()) and active and role='editor')
$$;
revoke all on all functions in schema ak_private from public,anon,authenticated;
grant execute on function ak_private.active_account(),ak_private.is_editor() to authenticated;

create table public.ak_opportunities (
 id text primary key check(id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
 title text not null check(length(trim(title)) between 1 and 160),
 organization text not null check(length(trim(organization)) between 1 and 160),
 category text not null check(category in ('Scholarship','Internship','Hackathon & competition','Event & webinar','Free course')),
 summary text not null check(length(trim(summary)) between 1 and 1800),
 audience text not null check(length(trim(audience)) between 1 and 1800),
 benefits text not null check(length(trim(benefits)) between 1 and 1800),
 location text not null check(length(trim(location)) between 1 and 160),
 deadline date not null, details text not null check(length(trim(details)) between 1 and 1800),
 format text not null check(format in ('Online','Hybrid','In person','Self-paced')),
 image text not null check(image in ('campus','circuits','corridor','mangrove','notebook','studio','swatches','terrace','workshop')),
 tags text[] not null default '{}', status text not null default 'draft' check(status in ('published','draft')),
 revision integer not null default 1, created_at timestamptz not null default now()
);
create function ak_private.bump_revision() returns trigger language plpgsql set search_path='' as $$
begin new.revision=old.revision+1;return new;end $$;
create trigger ak_revision before update on public.ak_opportunities for each row execute function ak_private.bump_revision();
create table public.ak_saved (
 user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 listing_id text not null references public.ak_opportunities on delete cascade, primary key(user_id,listing_id)
);
create table public.ak_submissions (
 id uuid primary key default gen_random_uuid(),user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 listing_id text references public.ak_opportunities on delete set null,
 kind text not null check(kind in ('Practice application','Contact message')),
 title text not null check(length(trim(title)) between 1 and 160),
 name text not null check(length(trim(name)) between 1 and 160),
 message text not null check(length(trim(message)) between 1 and 1800),
 status text not null default 'Pending' check(status in ('Pending','Reviewed','Returned')),
 date timestamptz not null default now()
);
create unique index ak_one_application on public.ak_submissions(user_id,listing_id) where listing_id is not null;
create index ak_listings_status on public.ak_opportunities(status,deadline);
create table public.ak_site_values (
 kind text not null, id text not null,value text not null check(length(trim(value)) between 1 and 1800),primary key(kind,id),
 check((kind='setting' and id in ('edition','intro')) or (kind='media' and id in ('campus','circuits','corridor','mangrove','notebook','studio','swatches','terrace','workshop')))
);
alter table public.ak_profiles enable row level security;
alter table public.ak_opportunities enable row level security;
alter table public.ak_saved enable row level security;
alter table public.ak_submissions enable row level security;
alter table public.ak_site_values enable row level security;
revoke all on public.ak_profiles,public.ak_opportunities,public.ak_saved,public.ak_submissions,public.ak_site_values from public,anon,authenticated;
grant usage on schema public to anon,authenticated;
grant select on public.ak_opportunities,public.ak_site_values to anon,authenticated;
grant select on public.ak_profiles,public.ak_saved,public.ak_submissions to authenticated;
grant update(role,active) on public.ak_profiles to authenticated;
grant insert,update,delete on public.ak_opportunities to authenticated;
grant insert,delete on public.ak_saved to authenticated;
grant insert(id,kind,listing_id,title,name,message),update(status) on public.ak_submissions to authenticated;
grant insert,update on public.ak_site_values to authenticated;
create policy ak_profiles_read on public.ak_profiles for select to authenticated using(id=(select auth.uid()) or (select ak_private.is_editor()));
create policy ak_manage_others on public.ak_profiles for update to authenticated using(id<>(select auth.uid()) and (select ak_private.is_editor())) with check(id<>(select auth.uid()) and (select ak_private.is_editor()));
create policy ak_public_catalog on public.ak_opportunities for select to anon,authenticated using(status='published');
create policy ak_editor_catalog on public.ak_opportunities for all to authenticated using((select ak_private.is_editor())) with check((select ak_private.is_editor()));
create policy ak_saved_read on public.ak_saved for select to authenticated using(user_id=(select auth.uid()) and (select ak_private.active_account()));
create policy ak_saved_insert on public.ak_saved for insert to authenticated with check(user_id=(select auth.uid()) and (select ak_private.active_account()) and exists(select from public.ak_opportunities o where o.id=listing_id and o.status='published'));
create policy ak_saved_remove on public.ak_saved for delete to authenticated using(user_id=(select auth.uid()) and (select ak_private.active_account()));
create policy ak_inbox_read on public.ak_submissions for select to authenticated using((select ak_private.is_editor()) or (user_id=(select auth.uid()) and (select ak_private.active_account())));
create policy ak_submit on public.ak_submissions for insert to authenticated with check(user_id=(select auth.uid()) and (select ak_private.active_account()) and status='Pending' and
 ((kind='Contact message' and listing_id is null) or (kind='Practice application' and exists(select from public.ak_opportunities o where o.id=listing_id and o.status='published' and o.title=ak_submissions.title and o.deadline >= (now() at time zone 'Asia/Manila')::date))));
create policy ak_review on public.ak_submissions for update to authenticated using((select ak_private.is_editor())) with check((select ak_private.is_editor()));
create policy ak_site_read on public.ak_site_values for select to anon,authenticated using(true);
create policy ak_site_edit on public.ak_site_values for all to authenticated using((select ak_private.is_editor())) with check((select ak_private.is_editor()));
commit;
