// Entrée Cloudflare Worker de Simboard : sert le site construit (dist/)
// et route les appels /api/files/* vers les mêmes gestionnaires que les
// Pages Functions, pour que le déploiement marche en Workers comme en Pages.
import { onRequestPost as upload } from './functions/api/files/upload.js';
import { onRequestGet as download } from './functions/api/files/download.js';
import { onRequestPost as deleteFile } from './functions/api/files/delete.js';

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const context = { request, env, ctx };
    if (url.pathname === '/api/files/upload' && request.method === 'POST') {
      return upload(context);
    }
    if (url.pathname === '/api/files/download' && request.method === 'GET') {
      return download(context);
    }
    if (url.pathname === '/api/files/delete' && request.method === 'POST') {
      return deleteFile(context);
    }
    if (url.pathname.startsWith('/api/')) {
      return new Response(JSON.stringify({ error: 'Route inconnue.' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
      });
    }
    return env.ASSETS.fetch(request);
  },
};
