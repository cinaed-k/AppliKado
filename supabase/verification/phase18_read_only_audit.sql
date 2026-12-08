-- Optional diagnostic. Run in Supabase SQL Editor after migration 007.
-- Returns schema metadata only, not any student records or secrets.
select schemaname,tablename,rowsecurity from pg_tables
 where schemaname='public' and tablename like 'ak\_%' escape '\' order by tablename;
select schemaname,tablename,policyname,roles,cmd,qual,with_check from pg_policies
 where (schemaname='public' and tablename like 'ak\_%' escape '\') or (schemaname='storage' and tablename='objects' and policyname like 'ak\_%' escape '\') order by schemaname,tablename,policyname;
select grantee,table_name,privilege_type from information_schema.role_table_grants
 where table_schema='public' and table_name like 'ak\_%' escape '\' and grantee in ('anon','authenticated','PUBLIC') order by table_name,grantee,privilege_type;
select grantee,table_name,column_name,privilege_type from information_schema.column_privileges
 where table_schema='public' and table_name in ('ak_profiles','ak_submissions') and grantee in ('anon','authenticated','PUBLIC') and privilege_type in ('INSERT','UPDATE') order by table_name,column_name,grantee;
select indexname,indexdef from pg_indexes where schemaname='public' and tablename='ak_submissions';
select p.proname,pg_get_function_identity_arguments(p.oid) as arguments,p.prosecdef as security_definer,p.proconfig,
 has_function_privilege('anon',p.oid,'EXECUTE') as anon_execute,
 has_function_privilege('authenticated',p.oid,'EXECUTE') as authenticated_execute
 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname like 'ak\_%' escape '\' order by p.proname;
