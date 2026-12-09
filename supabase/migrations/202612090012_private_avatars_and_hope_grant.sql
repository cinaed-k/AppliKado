begin;

-- Avatar files contain personal profile imagery. Keep public opportunity media separate.
do $$ begin
 if not exists (select 1 from storage.buckets where id='ak-avatars') then
   raise exception 'The ak-avatars bucket is missing; apply the earlier storage migrations first';
 end if;
end $$;
update storage.buckets set public=false where id='ak-avatars';
drop policy if exists ak_avatar_read on storage.objects;
create policy ak_avatar_read on storage.objects for select to authenticated using (
 bucket_id='ak-avatars'
 and (select ak_private.active_account())
 and name ~ ('^'||(select auth.uid())::text||'/[0-9a-f-]{36}\.webp$')
);

-- Correct the Hope Grant record only while it still has the older seeded copy.
update public.ak_opportunities
set summary='Full tuition-and-fees grant for eligible incoming first-year applicants who demonstrate financial need.',
    audience='Filipino incoming first-year undergraduates accepted to an eligible Benilde program, with a Grade 7 to 11 GPA of at least 85% and no grade below 80%; financial need and recognized partner-NGO endorsement are required. See details and official criteria for all conditions.',
    benefits='Full tuition and fees, subject to admission, financial-need, and grant criteria.',
    details='Maintain an active admission application, pass the Benilde Entrance Exam, and select Yes when asked whether you are applying for the Benilde scholarship. Eligibility also requires acceptance to an eligible degree program under the School of Diplomacy and Governance, School of Hotel, Restaurant, and Institution Management, School of Management and Information Technology, School of Multidisciplinary Studies, or School of Deaf Education and Applied Studies (BSLI); Senior High School graduation; a Grade 7 to 11 GPA of at least 85% with no grade below 80%; financial need; no immediate family member who has availed of any Benilde financial grant; and membership and endorsement by a recognized, accredited partner NGO. Review the official grant criteria and application schedule. The 1st Term AY 2027-2028 schedule lists January 20, 2027 as the regular deadline; late applications may be accommodated after Batch 1 results, so confirm timing with Benilde.',
    source_url='https://helpdesk.benilde.edu.ph/hc/en-us/articles/62372305179801-Benildean-Hope-Grant',
    source_checked_at='2026-12-09T17:02:43+08:00'
where id='real-benilde-hope-2027'
  and summary='Financial assistance for incoming first-year applicants in designated Benilde schools.'
  and audience='Incoming undergraduate applicants to eligible degree programs with Grades 7–11 GPA of at least 85%; confirm the full criteria with admissions.'
  and benefits='Financial assistance subject to assessment; confirm the amount and coverage with Benilde.'
  and details='Consult the official grant criteria and select scholarship intent in the admissions application. The published application schedule lists January 20 as the regular deadline.'
  and source_url='https://helpdesk.benilde.edu.ph/hc/en-us/articles/61028792416153-Scholarship-Application-Schedule';

commit;
