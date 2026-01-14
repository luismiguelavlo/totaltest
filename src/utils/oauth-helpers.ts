/**
 * Utilidades para manejar autenticación OAuth
 * 
 * Funciones helper para iniciar autenticación OAuth con diferentes proveedores.
 */

import { createClient } from '@/lib/supabase/client';
import { getClientOrigin } from '@/utils/get-client-origin';
import { safeStorageSet, safeStorageRemove } from '@/utils/storage-utils';
import type { OAuthProvider } from '@/utils/oauth-provider';

/**
 * Inicia autenticación OAuth con un proveedor específico
 * 
 * @param provider - Proveedor OAuth ('google', 'facebook', 'apple')
 * @param onError - Callback opcional para manejar errores
 * @param onStart - Callback opcional que se ejecuta al iniciar
 * 
 * @returns Promise que se resuelve cuando se inicia la autenticación
 */
export const initiateOAuthAuth = async (
  provider: OAuthProvider,
  onError?: (error: string) => void,
  onStart?: () => void
): Promise<void> => {
  try {
    onStart?.();
    
    // ✅ Mejor práctica: Usar utilidad segura de storage
    const storageKey = `oauth-${provider}-started`;
    safeStorageSet(storageKey, Date.now().toString(), 'sessionStorage');

    const publicOrigin = getClientOrigin();
    const redirectUrl = `${publicOrigin}/auth/callback`;

    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: redirectUrl,
      },
    });

    if (error) {
      safeStorageRemove(storageKey, 'sessionStorage');
      onError?.(error.message ?? `No se pudo iniciar sesión con ${provider}. Por favor, intenta de nuevo.`);
    }
  } catch (err: any) {
    const storageKey = `oauth-${provider}-started`;
    safeStorageRemove(storageKey, 'sessionStorage');
    onError?.(err?.message ?? `Ocurrió un error inesperado al intentar iniciar sesión con ${provider}.`);
  }
};

