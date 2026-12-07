-- Additive migration: existing accounts and roles remain unchanged.
begin;
alter table public.ak_profiles add column if not exists university text not null default '' check(length(university)<=160), add column if not exists course text not null default '' check(length(course)<=160), add column if not exists year_level text not null default '' check(year_level in ('','1st year','2nd year','3rd year','4th year','5th year or higher','Other')), add column if not exists interests text[] not null default '{}' check(cardinality(interests)<=5 and interests <@ array['Scholarship','Internship','Hackathon & competition','Event & webinar','Free course']::text[]);
-- Narrow RPC: no role or active parameter, no new direct profile update grants.
create or replace function public.ak_update_my_profile(p_name text,p_university text,p_course text,p_year_level text,p_interests text[]) returns public.ak_profiles language plpgsql security definer set search_path='' as $$
declare result public.ak_profiles;
begin
 if auth.uid() is null or not ak_private.active_account() then raise exception 'Active account required'; end if;
 if p_name is null or length(trim(p_name)) not between 2 and 160 then raise exception 'Invalid display name'; end if;
 update public.ak_profiles set name=trim(p_name), university=trim(coalesce(p_university,'')), course=trim(coalesce(p_course,'')), year_level=coalesce(p_year_level,''), interests=coalesce(p_interests,'{}') where id=auth.uid() and active returning * into result;
 if not found then raise exception 'Account unavailable'; end if;
 return result;
end $$;
revoke all on function public.ak_update_my_profile(text,text,text,text,text[]) from public,anon,authenticated;
grant execute on function public.ak_update_my_profile(text,text,text,text,text[]) to authenticated;
commit;
