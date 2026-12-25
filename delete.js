// POST /api/files/delete { key, creation_id } — supprime un ancien
// fichier R2 (remplacement). Propriétaire/admin uniquement.
import {
  bearer, getUser, getCreation, getMyProfile, isOwnerOrAdmin, json,
} from '../../_lib/supabase.js';

export async function onRequestPost({ request, env }) {
  if (!env.CC_FILES) {
    return json({ error: 'Stockage R2 non branché (binding CC_FILES manquant).' }, 501);
  }
  const token = bearer(request);
  const user = await getUser(env, token);
  if (!user) return json({ error: 'Connexion requise.' }, 401);

  let body;
  try { body = await request.json(); } catch {
    return json({ error: 'JSON invalide.' }, 400);
  }
  const { key, creation_id: creationId } = body || {};
  if (!key || !creationId) return json({ error: 'key et creation_id requis.' }, 400);

  const [creation, profile] = await Promise.all([
    getCreation(env, token, creationId),
    getMyProfile(env, token),
  ]);
  if (!creation) return json({ error: 'Création introuvable.' }, 404);
  if (!isOwnerOrAdmin(creation, user, profile)) {
    return json({ error: 'Tu n’es pas propriétaire de cette création.' }, 403);
  }
  // Ne jamais supprimer le fichier actuellement référencé, ni un fichier
  // hors du préfixe de la création (sauf admin).
  if (key === creation.file_path) {
    return json({ error: 'Ce fichier est celui actuellement publié.' }, 409);
  }
  if (profile?.role !== 'admin' && !key.includes(`/${creationId}/`)) {
    return json({ error: 'Clé hors de cette création.' }, 403);
  }
  await env.CC_FILES.delete(key);
  return json({ ok: true });
}
