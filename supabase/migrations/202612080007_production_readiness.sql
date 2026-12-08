-- Apply after 001–006. Atomic self-profile changes; existing grants and rows remain intact.
begin;
create or replace function public.ak_save_my_profile(p_name text,p_university text,p_course text,p_year_level text,p_interests text[],p_location text)
returns public.ak_profiles language plpgsql security definer set search_path='' as $$
declare result public.ak_profiles;
begin
 if auth.uid() is null or not ak_private.active_account() then raise exception 'Active account required' using errcode='42501'; end if;
 if p_name is null or length(trim(p_name)) not between 2 and 160 then raise exception 'Invalid display name' using errcode='22023'; end if;
 update public.ak_profiles set name=trim(p_name), university=trim(coalesce(p_university,'')), course=trim(coalesce(p_course,'')), year_level=coalesce(p_year_level,''), interests=coalesce(p_interests,'{}'), preferred_location=trim(coalesce(p_location,'')) where id=auth.uid() and active returning * into result;
 if not found then raise exception 'Account unavailable' using errcode='42501'; end if;
 return result;
end $$;
revoke all on function public.ak_save_my_profile(text,text,text,text,text[],text) from public,anon,authenticated;
grant execute on function public.ak_save_my_profile(text,text,text,text,text[],text) to authenticated;
commit;
