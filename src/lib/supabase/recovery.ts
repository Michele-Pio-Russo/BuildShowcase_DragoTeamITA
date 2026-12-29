import { createClient } from '@supabase/supabase-js';

/**
 * Client usa e getta per il recupero password.
 * - La sessione resta in memoria: chi ha solo verificato il codice non risulta connesso al sito
 *   (e il middleware non lo manda alla dashboard prima che scelga la nuova password).
 * - Flusso "implicit" come nell'app: con PKCE (predefinito di @supabase/ssr) un eventuale link
 *   nella stessa email non funzionerebbe sul sito dell'app, che è un dominio diverso.
 */
export function createRecoveryClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      auth: {
        flowType: 'implicit',
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    }
  );
}
