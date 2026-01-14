/**
 * Hook para gestionar estados de carga de autenticación OAuth
 *
 * Maneja la verificación y reseteo de estados de carga para múltiples
 * proveedores OAuth (Google, Facebook, Apple) cuando el usuario regresa
 * después de cancelar o completar la autenticación.
 *
 * @module Hooks
 */

import { useEffect, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import { safeStorageGet, safeStorageRemove } from '@/utils/storage-utils';
import { useInterval } from './useInterval';

type OAuthProvider = 'google' | 'facebook' | 'apple';

interface OAuthLoadingState {
  google: boolean;
  facebook: boolean;
  apple: boolean;
}

interface UseOAuthStateManagerProps {
  loadingState: OAuthLoadingState;
  setLoadingState: (state: OAuthLoadingState | ((prev: OAuthLoadingState) => OAuthLoadingState)) => void;
}

/**
 * Hook para gestionar estados de carga OAuth
 *
 * Verifica periódicamente y cuando la ventana recupera el foco si los estados
 * de carga deben ser reseteados (por timeout o porque la sesión no se completó).
 *
 * @param loadingState - Estado actual de carga para cada proveedor
 * @param setLoadingState - Función para actualizar el estado de carga
 *
 * @example
 * ```typescript
 * const [oauthLoading, setOAuthLoading] = useState({
 *   google: false,
 *   facebook: false,
 *   apple: false
 * });
 *
 * useOAuthStateManager({
 *   loadingState: oauthLoading,
 *   setLoadingState: setOAuthLoading
 * });
 * ```
 */
export const useOAuthStateManager = ({ loadingState, setLoadingState }: UseOAuthStateManagerProps): void => {
  const supabase = createClient();
  const OAUTH_TIMEOUT = 300000; // 5 minutos

  const checkOAuthLoadingState = useCallback(
    async (provider: OAuthProvider, isLoading: boolean, now: number) => {
      const storageKey = `oauth-${provider}-started`;
      // ✅ Mejor práctica: Usar utilidad segura de storage
      const startedTime = safeStorageGet(storageKey, 'sessionStorage');

      if (!startedTime) {
        return;
      }

      // ✅ Validación: Verificar que parseInt no retorne NaN
      const startedTimestamp = Number.parseInt(startedTime, 10);
      if (isNaN(startedTimestamp)) {
        // Si el timestamp no es válido, limpiar y salir
        safeStorageRemove(storageKey, 'sessionStorage');
        setLoadingState((prev) => ({ ...prev, [provider]: false }));
        return;
      }

      const elapsed = now - startedTimestamp;

      if (elapsed > OAUTH_TIMEOUT) {
        setLoadingState((prev) => ({ ...prev, [provider]: false }));
        safeStorageRemove(storageKey, 'sessionStorage');
        return;
      }

      if (!isLoading) {
        return;
      }

      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) {
        setLoadingState((prev) => ({ ...prev, [provider]: false }));
        safeStorageRemove(storageKey, 'sessionStorage');
      }
    },
    [supabase, setLoadingState]
  );

  useEffect(() => {
    const checkAndResetLoadingStates = async () => {
      const now = Date.now();

      await Promise.all([
        checkOAuthLoadingState('google', loadingState.google, now),
        checkOAuthLoadingState('facebook', loadingState.facebook, now),
        checkOAuthLoadingState('apple', loadingState.apple, now),
      ]);
    };

    const handleFocus = () => {
      checkAndResetLoadingStates();
    };

    // Verificar inmediatamente al montar
    checkAndResetLoadingStates();

    // También verificar cuando la ventana recupera el foco
    if (typeof window !== 'undefined') {
      window.addEventListener('focus', handleFocus);
    }

    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('focus', handleFocus);
      }
    };
  }, [checkOAuthLoadingState]);

  // ✅ Mejor práctica: Usar hook useInterval para verificación periódica
  // Solo verificar si hay estados en carga (optimización de rendimiento)
  const hasLoadingState = loadingState.google || loadingState.facebook || loadingState.apple;
  useInterval(
    () => {
      if (hasLoadingState) {
        const now = Date.now();
        Promise.all([
          checkOAuthLoadingState('google', loadingState.google, now),
          checkOAuthLoadingState('facebook', loadingState.facebook, now),
          checkOAuthLoadingState('apple', loadingState.apple, now),
        ]).catch(console.error);
      }
    },
    // ✅ Optimización: Aumentar intervalo a 5 segundos y solo ejecutar si hay estados en carga
    hasLoadingState ? 5000 : null
  );
};
