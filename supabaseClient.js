import { createClient } from '@supabase/supabase-js';

// Valeurs publiques du projet Supabase de Simboard (clé publishable,
// faite pour être publique). Les variables d'environnement, si elles
// existent, priment sur ces valeurs par défaut.
const url = import.meta.env.VITE_SUPABASE_URL
  || 'https://zezxrmqcsxevzejhcczd.supabase.co';
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY
  || 'sb_publishable_1ipDKAfBFapOWT8E-MEFuQ_8toHSBHg';

// Sans variables d'environnement, le site tourne en mode aperçu local
// (lecture seule) pour pouvoir le regarder avant de créer les comptes.
export const isConfigured = Boolean(url && anonKey && !url.includes('TON-PROJET'));
export const supabase = isConfigured ? createClient(url, anonKey) : null;
