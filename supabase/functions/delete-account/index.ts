import { createClient } from 'npm:@supabase/supabase-js@2.49.8';

// No user ID is accepted from the request. Identity comes from a verified JWT and fresh password authentication.
const headers = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Cache-Control': 'no-store' };
const reply = (message: string, status = 200) => Response.json({ ok: status === 200, message }, { status, headers });
const options = { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } };
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  if (req.method !== 'POST') return reply('Method not allowed.', 405);
  const token = req.headers.get('Authorization')?.match(/^Bearer (\S+)$/i)?.[1];
  if (!token) return reply('Sign in again to continue.', 401);
  const url = Deno.env.get('SUPABASE_URL'), anon = Deno.env.get('SUPABASE_ANON_KEY'), key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !anon || !key) return reply('Account deletion is not configured. Contact the project team.', 503);
  try {
    const auth = createClient(url, anon, options);
    const { data: identity, error: identityError } = await auth.auth.getUser(token);
    const user = identity.user;
    if (identityError || !user?.email) return reply('Sign in again to continue.', 401);
    const raw = await req.text();
    if (raw.length > 4096) return reply('Invalid request.', 400);
    const { password, confirmation } = JSON.parse(raw);
    if (confirmation !== 'DELETE' || typeof password !== 'string' || password.length < 1 || password.length > 128) return reply('Enter your password and type DELETE.', 400);
    const { data: verified, error: passwordError } = await auth.auth.signInWithPassword({ email: user.email, password });
    if (passwordError || verified.user?.id !== user.id) return reply('Password verification failed. Reset your password if you normally use Google or an email link.', 403);
    // Revoke only the temporary verification session, not the caller's session.
    await auth.auth.signOut({ scope: 'local' });
    const admin = createClient(url, key, options);
    const { data: avatars, error: prepareError } = await admin.rpc('ak_begin_account_deletion', { p_user: user.id });
    if (prepareError) {
      const safe = /Editorial accounts|Shared media|Account profile unavailable/.test(prepareError.message);
      return reply(safe ? prepareError.message : 'Could not prepare account deletion. Contact the project team.', 409);
    }
    // Storage API removes object bytes as well as metadata. Never delete shared listing media.
    for (let i = 0; i < (avatars ?? []).length; i += 100) {
      const { error } = await admin.storage.from('ak-avatars').remove(avatars.slice(i, i + 100));
      if (error) return reply('Deletion is pending. Sign in and retry, or contact the project team.', 503);
    }
    const { error: deletionError } = await admin.auth.admin.deleteUser(user.id, false);
    if (deletionError) return reply('Deletion is pending. Sign in and retry, or contact the project team.', 503);
    return reply('Your account has been deleted.');
  } catch { return reply('Unable to complete account deletion. Check your account before retrying.', 503); }
});
