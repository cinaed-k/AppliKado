-- OPTIONAL: after the Edge Function is deployed and secrets configured.
-- Enable pg_cron and pg_net via the Supabase dashboard first.
-- Replace the two placeholders below. Run ONLY in your private Supabase SQL editor.
-- The Vault secret must match AK_PUSH_CRON_SECRET in the Edge Function.
-- If repeating setup, update the existing Vault entries instead of creating duplicates.
select vault.create_secret('https://YOUR_PROJECT_REF.supabase.co', 'ak_push_project_url');
select vault.create_secret('REPLACE_WITH_YOUR_RANDOM_CRON_SECRET', 'ak_push_cron_secret');
-- Named job is updated if already present.
select cron.schedule('applikado-push-reminders','*/15 * * * *', $$
 select net.http_post(
  url := (select decrypted_secret from vault.decrypted_secrets where name='ak_push_project_url') || '/functions/v1/send-reminders',
  headers := jsonb_build_object('Content-Type','application/json','x-ak-cron-secret',(select decrypted_secret from vault.decrypted_secrets where name='ak_push_cron_secret')),
  body := '{}'::jsonb, timeout_milliseconds := 120000
 );
$$);
-- To pause delivery: select cron.unschedule('applikado-push-reminders');
