import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// Los dos valores son públicos: lo que cada uno puede hacer lo deciden los permisos de la base.
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

export const supabase: SupabaseClient | null = url && key ? createClient(url, key) : null;

export class NotConnectedError extends Error {}

export function client(): SupabaseClient {
  if (!supabase) throw new NotConnectedError('Falta conectar la base (VITE_SUPABASE_URL y VITE_SUPABASE_PUBLISHABLE_KEY)');
  return supabase;
}
