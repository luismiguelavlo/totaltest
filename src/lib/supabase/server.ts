/**
 * Server-side Supabase instance
 * Used in Server Components, Server Actions, and Route Handlers
 *
 * Las variables se inyectan en RUNTIME desde OpenShift ConfigMap
 */

import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

/**
 * Creates a Supabase client for server-side operations
 * @returns Supabase client instance
 * @throws Error if required environment variables are not set in runtime
 */
export async function createClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  // Validar que las variables sean válidas (no placeholders de Docker)
  const isValidUrl =
    supabaseUrl &&
    supabaseUrl.trim() !== '' &&
    !supabaseUrl.startsWith('$') &&
    supabaseUrl !== 'https://placeholder.supabase.co';

  const isValidKey =
    supabaseAnonKey &&
    supabaseAnonKey.trim() !== '' &&
    !supabaseAnonKey.startsWith('$') &&
    supabaseAnonKey !== 'placeholder-key';

  if (!isValidUrl || !isValidKey) {
    throw new Error(
      'Missing Supabase environment variables. Please check NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY'
    );
  }

  const cookieStore = await cookies();
  cookieStore.getAll();

  const client = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // The `setAll` method was called from a Server Component.
          // This can be ignored if you have middleware refreshing
          // user sessions.
        }
      },
    },
  });

  return client;
}
