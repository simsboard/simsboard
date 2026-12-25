// Aide partagée des Pages Functions Simboard.
// Aucun secret ici : on réutilise l'URL Supabase et la clé anon (publique),
// et le JWT de l'utilisatrice transmis par le site. La RLS Supabase reste
// la source de vérité des droits.

export function supabaseEnv(env) {
  return {
    url: (env.SUPABASE_URL || env.VITE_SUPABASE_URL || '').replace(/\/$/, ''),
    anonKey: env.SUPABASE_ANON_KEY || env.VITE_SUPABASE_ANON_KEY || '',
  };
}

export function bearer(request) {
  const auth = request.headers.get('Authorization') || '';
  return auth.startsWith('Bearer ') ? auth.slice(7) : null;
}

export function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}

// Vérifie le JWT auprès de Supabase Auth et renvoie l'utilisateur, ou null.
export async function getUser(env, token) {
  if (!token) return null;
  const { url, anonKey } = supabaseEnv(env);
  if (!url || !anonKey) return null;
  const res = await fetch(`${url}/auth/v1/user`, {
    headers: { apikey: anonKey, Authorization: `Bearer ${token}` },
  });
  if (!res.ok) return null;
  return res.json();
}

// Lit une création via PostgREST avec le JWT fourni (ou en anonyme).
// La RLS décide de la visibilité : publiée = publique, brouillon =
// propriétaire/admin uniquement.
export async function getCreation(env, token, creationId) {
  const { url, anonKey } = supabaseEnv(env);
  if (!url || !anonKey || !creationId) return null;
  const select = 'id,creator_id,title,status,access,free_release_date,'
    + 'download_kind,file_path,creator:profiles!creations_creator_id_fkey(owner_id,role)';
  const res = await fetch(
    `${url}/rest/v1/creations?id=eq.${encodeURIComponent(creationId)}`
      + `&select=${encodeURIComponent(select)}`,
    {
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${token || anonKey}`,
        Accept: 'application/json',
      },
    },
  );
  if (!res.ok) return null;
  const rows = await res.json();
  return rows[0] || null;
}

// Profil de l'utilisateur connecté (rôle), via PostgREST + RLS.
export async function getMyProfile(env, token) {
  const { url, anonKey } = supabaseEnv(env);
  if (!url || !anonKey || !token) return null;
  const user = await getUser(env, token);
  if (!user) return null;
  const res = await fetch(
    `${url}/rest/v1/profiles?owner_id=eq.${encodeURIComponent(user.id)}`
      + '&select=id,owner_id,role,username',
    {
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
    },
  );
  if (!res.ok) return null;
  const rows = await res.json();
  return rows[0] || null;
}

export function isOwnerOrAdmin(creation, user, profile) {
  if (!user) return false;
  if (profile?.role === 'admin') return true;
  return creation?.creator?.owner_id === user.id;
}

export function isDownloadAllowed(creation, user, profile) {
  if (!creation) return false;
  if (isOwnerOrAdmin(creation, user, profile)) return true;
  if (creation.status !== 'published') return false;
  if (creation.access === 'free') return true;
  return Boolean(creation.free_release_date)
    && new Date(creation.free_release_date) <= new Date();
}
