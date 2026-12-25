import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Sans variables d'environnement, le site tourne en mode aperçu local
// (lecture seule) pour pouvoir le regarder avant de créer les comptes.
export const isConfigured = Boolean(url && anonKey && !url.includes('TON-PROJET'));
export const supabase = isConfigured ? createClient(url, anonKey) : null;
