-- Phase 17: additive CMS content configuration and read-only editorial tools.
-- Run after migrations 001–005. Does not reset data or change storage deletion permissions.
begin;
-- PostgreSQL names the original unnamed table-level CHECK ak_site_values_check.
alter table public.ak_site_values drop constraint if exists ak_site_values_check;
alter table public.ak_site_values drop constraint if exists ak_site_values_content_keys;
alter table public.ak_site_values add constraint ak_site_values_content_keys check (
 (kind='setting' and id in ('edition','intro','hero_eyebrow','hero_title_first','hero_prefix','hero_title_second','hero_image','category_heading','featured_heading','steps_heading','cta_heading','cta_description','cta_label','show_categories','show_featured','show_steps','show_cta'))
 or (kind='media' and id in ('campus','circuits','corridor','mangrove','notebook','studio','swatches','terrace','workshop'))
);
alter table public.ak_site_values drop constraint if exists ak_site_values_home_format;
alter table public.ak_site_values add constraint ak_site_values_home_format check (
 kind<>'setting' or case
 when id='hero_image' then value in ('campus','circuits','corridor','mangrove','notebook','studio','swatches','terrace','workshop')
 when id in ('show_categories','show_featured','show_steps','show_cta') then value in ('yes','no')
 when id in ('hero_eyebrow','hero_title_first','cta_label') then length(trim(value))<=80
 when id='hero_prefix' then length(trim(value))<=40
 when id='hero_title_second' then length(trim(value))<=100
 when id in ('category_heading','featured_heading','steps_heading','cta_heading') then length(trim(value))<=120
 when id='cta_description' then length(trim(value))<=300
 else true end
);
-- One statement snapshot; RLS remains in force. Only content tables, not student data.
create or replace function public.ak_content_backup() returns jsonb
language plpgsql stable security invoker set search_path='' as $$
begin
 if not ak_private.is_editor() then raise exception 'Editor access required' using errcode='42501'; end if;
 return jsonb_build_object('format','applikado-content-v1','exported_at',now(),
 'opportunities',coalesce((select jsonb_agg(to_jsonb(o) order by o.id) from public.ak_opportunities o),'[]'::jsonb),
 'site_values',coalesce((select jsonb_agg(to_jsonb(v) order by v.kind,v.id) from public.ak_site_values v),'[]'::jsonb));
end $$;
revoke all on function public.ak_content_backup() from public,anon,authenticated;
grant execute on function public.ak_content_backup() to authenticated;
-- Read-only inventory: count ALL current and historical references, not just loaded page rows.
-- Security definer permits reading storage metadata only after explicit active-editor check.
create or replace function public.ak_media_inventory() returns table(path text,current_refs bigint,history_refs bigint,cleanup_candidate boolean)
language plpgsql stable security definer set search_path='' as $$
begin
 if not ak_private.is_editor() then raise exception 'Editor access required' using errcode='42501'; end if;
 return query
 with current_paths as (select p.file_path,count(*) as refs from public.ak_opportunities o cross join lateral unnest(o.image_paths) as p(file_path) group by p.file_path),
 historical_paths as (select p.file_path,count(*) as refs from public.ak_listing_history h cross join lateral jsonb_array_elements_text(case when jsonb_typeof(h.snapshot->'image_paths')='array' then h.snapshot->'image_paths' else '[]'::jsonb end) as p(file_path) group by p.file_path)
 select o.name,coalesce(c.refs,0),coalesce(h.refs,0),coalesce(c.refs,0)=0 and coalesce(h.refs,0)=0 and coalesce(o.created_at < now()-interval '7 days',false)
 from storage.objects o left join current_paths c on c.file_path=o.name left join historical_paths h on h.file_path=o.name
 where o.bucket_id='ak-opportunity-media' and o.name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$';
end $$;
revoke all on function public.ak_media_inventory() from public,anon,authenticated;
grant execute on function public.ak_media_inventory() to authenticated;
commit;
