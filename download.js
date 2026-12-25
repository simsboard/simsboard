// GET /api/files/download?creation_id=… — sert le fichier CC depuis R2
// après vérification des droits : gratuit publié = public ; accès
// anticipé non terminé ou brouillon = propriétaire/admin uniquement.
import {
  bearer, getUser, getCreation, getMyProfile, isDownloadAllowed, json,
} from '../../_lib/supabase.js';

export async function onRequestGet({ request, env }) {
  if (!env.CC_FILES) {
    return json({ error: 'Stockage R2 non branché (binding CC_FILES manquant).' }, 501);
  }
  const creationId = new URL(request.url).searchParams.get('creation_id');
  if (!creationId) return json({ error: 'creation_id requis.' }, 400);

  const token = bearer(request);
  const [user, creation] = await Promise.all([
    getUser(env, token),
    getCreation(env, token, creationId),
  ]);
  if (!creation) return json({ error: 'Création introuvable.' }, 404);
  const profile = user ? await getMyProfile(env, token) : null;
  if (!isDownloadAllowed(creation, user, profile)) {
    return json({ error: 'Téléchargement non autorisé (accès anticipé ou brouillon).' }, 403);
  }
  if (creation.download_kind !== 'file' || !creation.file_path) {
    return json({ error: 'Aucun fichier déposé pour cette création.' }, 404);
  }

  const object = await env.CC_FILES.get(creation.file_path);
  if (!object) return json({ error: 'Fichier introuvable dans le stockage.' }, 404);

  const filename = object.customMetadata?.original_name
    || creation.file_path.split('/').pop();
  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set('Content-Type', 'application/octet-stream');
  headers.set('Content-Disposition',
    `attachment; filename="${filename.replace(/"/g, '')}"`);
  headers.set('Cache-Control', 'private, no-store');
  if (object.size) headers.set('Content-Length', String(object.size));
  return new Response(object.body, { headers });
}
