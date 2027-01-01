const allowedOrigins = new Set([
  'https://jenniferotele.github.io',
  'http://localhost:4173',
  'http://localhost:4174',
  'http://localhost:4180',
  'http://127.0.0.1:4173',
  'http://127.0.0.1:4174',
  'http://127.0.0.1:4180'
]);

const headers = origin => ({
  'Access-Control-Allow-Origin': origin,
  'Access-Control-Allow-Headers': 'authorization, apikey, x-client-info, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type': 'application/json',
  'Cache-Control': 'no-store',
  'Vary': 'Origin'
});
const json = (body, status, origin) => new Response(JSON.stringify(body), {
  status,
  headers: headers(origin)
});

Deno.serve(async request => {
  const origin = request.headers.get('origin') || '';
  if (!allowedOrigins.has(origin)) return new Response('Forbidden', { status: 403 });
  if (request.method === 'OPTIONS') return new Response('ok', { headers: headers(origin) });
  if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405, origin);

  const authorization = request.headers.get('authorization') || '';
  if (!authorization.startsWith('Bearer ')) return json({ error: 'Sign-in required' }, 401, origin);

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!supabaseUrl || !serviceRoleKey) {
    return json({ error: 'Account deletion is not configured' }, 503, origin);
  }

  let userId;
  try {
    const userResponse = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: { Authorization: authorization }
    });
    if (!userResponse.ok) return json({ error: 'Sign-in required' }, 401, origin);
    const user = await userResponse.json();
    if (typeof user.id !== 'string' || !user.id) {
      return json({ error: 'Signed-in account could not be verified' }, 401, origin);
    }
    userId = user.id;
  } catch {
    return json({ error: 'Signed-in account could not be verified' }, 502, origin);
  }

  const adminHeaders = {
    apikey: serviceRoleKey,
    Authorization: `Bearer ${serviceRoleKey}`,
    'Content-Type': 'application/json'
  };

  try {
    const hqDelete = await fetch(`${supabaseUrl}/rest/v1/hq?user_id=eq.${encodeURIComponent(userId)}`, {
      method: 'DELETE',
      headers: adminHeaders
    });
    if (!hqDelete.ok) throw new Error(`hq deletion failed with ${hqDelete.status}`);

    const listMedia = await fetch(
      `${supabaseUrl}/storage/v1/object/list/media`,
      {
        method: 'POST',
        headers: adminHeaders,
        body: JSON.stringify({ prefix: userId, limit: 1000, offset: 0 })
      }
    );
    if (listMedia.ok) {
      const entries = await listMedia.json();
      const paths = Array.isArray(entries)
        ? entries.map(entry => typeof entry.name === 'string' ? `${userId}/${entry.name}` : null)
          .filter(Boolean)
        : [];
      if (paths.length) {
        const deleteMedia = await fetch(`${supabaseUrl}/storage/v1/object/media`, {
          method: 'DELETE',
          headers: adminHeaders,
          body: JSON.stringify({ prefixes: paths })
        });
        if (!deleteMedia.ok) throw new Error(`media deletion failed with ${deleteMedia.status}`);
      }
    } else {
      throw new Error(`media listing failed with ${listMedia.status}`);
    }

    const deleteUser = await fetch(`${supabaseUrl}/auth/v1/admin/users/${encodeURIComponent(userId)}`, {
      method: 'DELETE',
      headers: adminHeaders
    });
    if (!deleteUser.ok) throw new Error(`auth deletion failed with ${deleteUser.status}`);

    return json({ deleted: true }, 200, origin);
  } catch (error) {
    console.error('Account deletion failed:', error.message);
    return json({ error: 'Account deletion could not be completed safely' }, 502, origin);
  }
});
