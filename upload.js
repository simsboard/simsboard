// POST /api/files/upload — dépose un fichier CC (.package/.zip/.ts4script)
// dans Cloudflare R2. Réservé au propriétaire de la création (ou admin),
// vérifié par JWT Supabase + RLS. Renvoie la clé R2 à enregistrer dans
// creations.file_path.
import {
  bearer, getUser, getCreation, getMyProfile, isOwnerOrAdmin, json,
} from '../../_lib/supabase.js';

const MAX_BYTES = 50 * 1024 * 1024; // 50 Mo
const ALLOWED = ['.package', '.zip', '.ts4script'];

export async function onRequestPost({ request, env }) {
  if (!env.CC_FILES) {
    return json({ error: 'Stockage R2 non branché (binding CC_FILES manquant).' }, 501);
  }
  const token = bearer(request);
  const user = await getUser(env, token);
  if (!user) return json({ error: 'Connexion requise.' }, 401);

  let form;
  try { form = await request.formData(); } catch {
    return json({ error: 'Formulaire invalide.' }, 400);
  }
  const creationId = form.get('creation_id');
  const file = form.get('file');
  if (!creationId || !file || typeof file === 'string') {
    return json({ error: 'creation_id et file sont requis.' }, 400);
  }
  const lower = (file.name || '').toLowerCase();
  if (!ALLOWED.some((ext) => lower.endsWith(ext))) {
    return json({ error: 'Format non accepté (.package, .zip, .ts4script).' }, 400);
  }
  if (file.size > MAX_BYTES) {
    return json({ error: 'Fichier trop lourd (50 Mo maximum).' }, 413);
  }

  const [creation, profile] = await Promise.all([
    getCreation(env, token, creationId),
    getMyProfile(env, token),
  ]);
  if (!creation) return json({ error: 'Création introuvable.' }, 404);
  if (!isOwnerOrAdmin(creation, user, profile)) {
    return json({ error: 'Tu n’es pas propriétaire de cette création.' }, 403);
  }

  const safe = file.name.replace(/[^\w.-]+/g, '_');
  const key = `${user.id}/${creationId}/${Date.now()}-${safe}`;
  await env.CC_FILES.put(key, file.stream(), {
    httpMetadata: { contentType: 'application/octet-stream' },
    customMetadata: {
      creation_id: String(creationId),
      original_name: file.name,
      uploaded_by: user.id,
    },
  });
  return json({ key, size: file.size });
}
