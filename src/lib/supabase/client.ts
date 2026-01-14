/**
 * Client-side Supabase instance
 * Used in Client Components for browser-based operations
 * 
 * Las variables se inyectan en RUNTIME desde OpenShift ConfigMap
 */

import { createBrowserClient } from '@supabase/ssr'

// Cache de instancia para reutilizar el cliente
let clientInstance: ReturnType<typeof createBrowserClient> | null = null;

/**
 * Creates a Supabase client for client-side operations
 * @returns Supabase client instance
 * @throws Error if required environment variables are not set in runtime
 */
export function createClient() {
  // Si ya existe una instancia, reutilizarla
  if (clientInstance) {
    return clientInstance;
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  // Validar que las variables sean válidas (no placeholders de Docker)
  const isValidUrl = supabaseUrl && 
    supabaseUrl.trim() !== '' && 
    !supabaseUrl.startsWith('$') &&
    supabaseUrl !== 'https://placeholder.supabase.co';
  
  const isValidKey = supabaseAnonKey && 
    supabaseAnonKey.trim() !== '' && 
    !supabaseAnonKey.startsWith('$') &&
    supabaseAnonKey !== 'placeholder-key';

  if (!isValidUrl || !isValidKey) {
    // En build-time, las variables pueden no estar disponibles
    // Usar valores placeholder válidos para que el build no falle
    // En runtime, OpenShift inyectará las variables correctas
    if (typeof window !== 'undefined') {
      // En el cliente, si no hay variables válidas, lanzar error
      throw new Error(
        'Missing Supabase environment variables. Please check NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY'
      );
    }
    
   
    clientInstance = createBrowserClient(
      supabaseUrl ?? 'https://placeholder.supabase.co',
      supabaseAnonKey ?? 'placeholder-key'
    );
  } else {
    clientInstance = createBrowserClient(supabaseUrl, supabaseAnonKey);
  }

  return clientInstance;
}


