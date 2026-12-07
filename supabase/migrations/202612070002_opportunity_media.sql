-- Run after the original AppliKado migration. Safe to rerun; keeps existing records.
begin;
alter table public.ak_opportunities add column if not exists image_paths text[] not null default '{}';
alter table public.ak_opportunities add column if not exists image_alt text not null default '';
alter table public.ak_opportunities drop constraint if exists ak_image_paths_valid;
alter table public.ak_opportunities add constraint ak_image_paths_valid check (
 cardinality(image_paths) <= 4 and (cardinality(image_paths)=0 or (array_ndims(image_paths)=1 and array_position(image_paths,null) is null and array_to_string(image_paths,',') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp(,[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp){0,3}$'))
);
alter table public.ak_opportunities drop constraint if exists ak_image_alt_valid;
alter table public.ak_opportunities add constraint ak_image_alt_valid check (length(image_alt)<=160);
-- This bucket holds public listing photography only; do not store private documents here.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('ak-opportunity-media','ak-opportunity-media',true,5242880,array['image/webp'])
on conflict(id) do update set public=true,file_size_limit=5242880,allowed_mime_types=array['image/webp'];
drop policy if exists ak_media_editor_upload on storage.objects;
create policy ak_media_editor_upload on storage.objects for insert to authenticated with check (
 bucket_id='ak-opportunity-media' and (select ak_private.is_editor()) and
 name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$'
);
-- Immutable file names: editors upload new images instead of overwriting shared objects.
-- Unreferenced files can be cleaned up by a project administrator in Storage.
-- Improve only untouched fictional seed listings; preserve editor-modified records.
update public.ak_opportunities as o set image=v.new_image
from (values
 ('quiet-shelf-book-grant','campus','studio'),
 ('bilingual-stories-grant','campus','notebook'),
 ('accessible-interfaces-internship','circuits','swatches'),
 ('lab-notes-live','terrace','circuits'),
 ('archive-walk-and-talk','terrace','studio'),
 ('first-interview-rehearsal','terrace','workshop'),
 ('campus-energy-diaries','mangrove','circuits'),
 ('map-a-safer-walk','notebook','corridor'),
 ('exhibit-writing-essentials','notebook','studio')
) as v(id,old_image,new_image)
where o.id=v.id and o.image=v.old_image and o.revision=1 and cardinality(o.image_paths)=0;
commit;
