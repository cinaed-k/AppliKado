begin;
-- Existing content and uploads are preserved. Public metadata must not contain private evidence.
alter table public.ak_opportunities add column if not exists image_rights jsonb not null default '{}'::jsonb;
alter table public.ak_opportunities drop constraint if exists ak_image_rights_object;
alter table public.ak_opportunities add constraint ak_image_rights_object check (jsonb_typeof(image_rights)='object' and octet_length(image_rights::text)<=12000);
-- Validate new/changed credit entries, and require a credit for each newly associated image.
create or replace function ak_private.validate_image_rights() returns trigger language plpgsql set search_path='' as $$
declare p text; c jsonb; previous text[] := '{}'; old_rights jsonb := '{}'::jsonb;
begin
 if tg_op='UPDATE' then previous:=old.image_paths; old_rights:=old.image_rights; end if;
 for p in select jsonb_object_keys(new.image_rights) loop
  c:=new.image_rights->p;
  if not (p=any(new.image_paths)) then raise exception 'Image credit must refer to an attached image'; end if;
  if jsonb_typeof(c) is distinct from 'object' or (c->'confirmed') is distinct from 'true'::jsonb
    or coalesce(length(btrim(c->>'author')),0) not between 1 and 160
    or coalesce(length(c->>'source'),0) not between 9 and 1000
    or coalesce(c->>'source','') !~ '^https://[^[:space:]]+$'
    or coalesce(c->>'license','') not in ('Own work','CC BY 4.0','CC BY-SA 4.0','CC0 / public domain','Pexels License','Explicit permission','Other verified license')
  then raise exception 'Invalid image credit'; end if;
 end loop;
 foreach p in array new.image_paths loop
  if not (new.image_rights ? p) and ((not (p=any(previous))) or old_rights ? p) then
   -- Historic legacy restoration remains possible only where the same listing already used this path.
   if not exists (select 1 from public.ak_listing_history h where h.listing_id=new.id and h.snapshot->'image_paths' ? p and not (coalesce(h.snapshot->'image_rights','{}'::jsonb) ? p)) then
    raise exception 'New uploaded images require confirmed rights and attribution';
   end if;
  end if;
 end loop;
 return new;
end $$;
revoke all on function ak_private.validate_image_rights() from public,anon,authenticated;
drop trigger if exists ak_validate_image_rights on public.ak_opportunities;
create trigger ak_validate_image_rights before insert or update of image_paths,image_rights on public.ak_opportunities for each row execute function ak_private.validate_image_rights();
commit;
