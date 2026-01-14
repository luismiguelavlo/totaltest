/**
 * Hook para sincronizar sesión OAuth con el backend
 *
 * Sincroniza la sesión de Supabase con el backend solo cuando sea necesario,
 * usando cache inteligente para evitar sincronizaciones duplicadas.
 *
 * @module Hooks
 * @since 1.0.0
 */

import { useEffect, useCallback } from 'react';
import { usePathname, useSearchParams, useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { checkAuthStatusUseCaseThunk } from '@/store/slices/auth.slice';
import { useDispatch, useStore } from 'react-redux';
import type { AppDispatch, RootState } from '@/store/store';

/**
 * Cache para sincronización OAuth
 * Evita sincronizaciones duplicadas en el mismo flujo
 */
interface OAuthSyncCache {
  timestamp: number;
  pathname: string;
}

const OAUTH_SYNC_CACHE_DURATION = 10000; // 10 segundos
const OAUTH_SYNC_COMPLETED_FLAG = 'oauth-sync-completed'; // Flag en sessionStorage
let oauthSyncCache: OAuthSyncCache | null = null;

/**
 * Singleton pattern para refs de useOAuthSync
 * Permite que los refs persistan entre re-mounts del componente
 */
interface OAuthSyncRefs {
  syncAttempted: boolean;
  isRunning: boolean;
  lastPathname: string | null;
}

const oauthSyncRefsSingleton: OAuthSyncRefs = {
  syncAttempted: false,
  isRunning: false,
  lastPathname: null,
};

/**
 * Helper para acceder al singleton de forma segura
 */
const getSyncRefs = () => oauthSyncRefsSingleton;
const setSyncAttempted = (value: boolean) => {
  oauthSyncRefsSingleton.syncAttempted = value;
};
const setIsRunning = (value: boolean) => {
  oauthSyncRefsSingleton.isRunning = value;
};
const setLastPathname = (value: string | null) => {
  oauthSyncRefsSingleton.lastPathname = value;
};

/**
 * Hook para sincronizar sesión OAuth con el backend
 *
 * Sincroniza automáticamente cuando:
 * - Hay sesión de Supabase
 * - NO hay cookie de backend
 * - NO se sincronizó recientemente
 * - NO viene del callback OAuth (ya se sincronizó allí)
 *
 * @param isGuestMode - Si está en modo invitado, no sincronizar
 *
 * @example
 * ```typescript
 * const isGuestMode = searchParams.get('mode') === 'guest';
 * useOAuthSync(isGuestMode);
 * ```
 */
export function useOAuthSync(isGuestMode: boolean) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const dispatch = useDispatch<AppDispatch>();
  const store = useStore<RootState>();

  // ✅ MEJORA: Detectar si el callback completó el sync exitosamente
  // Si hay query parameter oauth_sync=completed, establecer flag y limpiar URL
  useEffect(() => {
    if (typeof window === 'undefined') return;
    
    const oauthSyncParam = searchParams.get('oauth_sync');
    if (oauthSyncParam === 'completed') {
      // Establecer flag en sessionStorage indicando que el sync ya se completó
      const timestamp = Date.now();
      sessionStorage.setItem(OAUTH_SYNC_COMPLETED_FLAG, timestamp.toString());
      
      // Limpiar query parameter de la URL sin recargar
      const newSearchParams = new URLSearchParams(searchParams.toString());
      newSearchParams.delete('oauth_sync');
      const newUrl = newSearchParams.toString() 
        ? `${pathname}?${newSearchParams.toString()}`
        : pathname;
      router.replace(newUrl, { scroll: false });
    }
  }, [searchParams, pathname, router]);

  // ✅ FIX: Usar singleton global directamente en lugar de refs
  // Esto garantiza que los valores persistan entre re-mounts del componente

  const syncOAuthSession = useCallback(async () => {
    // Guard: Evitar ejecuciones simultáneas
    if (getSyncRefs().isRunning) {
      return;
    }

    setIsRunning(true);

    // Helper: Verificar si hay rate limiting activo
    const isRateLimited = (): boolean => {
      if (typeof window === 'undefined') return false;
      const rateLimitedTimestamp = sessionStorage.getItem('oauth-sync-rate-limited');
      if (!rateLimitedTimestamp) return false;
      
      const timestamp = parseInt(rateLimitedTimestamp, 10);
      const now = Date.now();
      
      if (isNaN(timestamp) || now >= timestamp) {
        // Rate limit expirado, limpiar flag
        sessionStorage.removeItem('oauth-sync-rate-limited');
        return false;
      }
      
      const waitTime = Math.ceil((timestamp - now) / 1000);
      console.warn(`[useOAuthSync] ⏸️ Rate limit activo, esperando ${waitTime} segundos antes de reintentar`);
      return true;
    };

    // Helper: Verificar condiciones iniciales
    const shouldSkipSync = (): boolean => {
      if (typeof window === 'undefined') return true;
      if (isGuestMode) return true;
      if (getSyncRefs().syncAttempted) return true;
      
      // ✅ CRÍTICO: Si hay rate limiting activo, NO sincronizar
      if (isRateLimited()) {
        return true;
      }
      
      // ✅ CRÍTICO: Si el callback ya completó el sync, NO sincronizar de nuevo
      if (isSyncCompletedByCallback()) {
        return true;
      }
      
      return false;
    };

    // Helper: Verificar si el callback ya completó el sync exitosamente
    const isSyncCompletedByCallback = (): boolean => {
      if (typeof window === 'undefined') return false;
      const completedTimestamp = sessionStorage.getItem(OAUTH_SYNC_COMPLETED_FLAG);
      if (!completedTimestamp) return false;
      
      // Verificar que el flag no sea muy antiguo (más de 5 minutos)
      const timestamp = parseInt(completedTimestamp, 10);
      const now = Date.now();
      const MAX_FLAG_AGE = 5 * 60 * 1000; // 5 minutos
      
      if (isNaN(timestamp) || (now - timestamp) > MAX_FLAG_AGE) {
        // Flag expirado, limpiarlo
        sessionStorage.removeItem(OAUTH_SYNC_COMPLETED_FLAG);
        return false;
      }
      
      return true;
    };

    // Helper: Verificar si viene del callback OAuth
    const isFromOAuthCallback = (): boolean => {
      return (
        document.referrer.includes('/auth/callback') || sessionStorage.getItem('oauth-callback-processed') === 'true'
      );
    };

    // Helper: Verificar cache
    const isCached = (cacheKey: string, now: number): boolean => {
      return !!(
        oauthSyncCache &&
        oauthSyncCache.pathname === cacheKey &&
        now - oauthSyncCache.timestamp < OAUTH_SYNC_CACHE_DURATION
      );
    };

    // Helper: Esperar si viene del callback OAuth
    const waitIfFromOAuthCallback = async (): Promise<void> => {
      await new Promise((resolve) => setTimeout(resolve, 200));
      sessionStorage.setItem('oauth-sync-attempted', 'true');
    };

    // Helper: Esperar si viene de /general (primera vez)
    const waitIfFromGeneral = async (): Promise<void> => {
      if (pathname === '/general' && !sessionStorage.getItem('oauth-sync-attempted')) {
        // Reducir delay cuando ya estás en /general (solo primera vez)
        await new Promise((resolve) => setTimeout(resolve, 100));
        sessionStorage.setItem('oauth-sync-attempted', 'true');
      }
    };

    // Helper: Verificar cookie del backend de forma robusta
    const hasValidBackendCookie = (): boolean => {
      if (typeof document === 'undefined') return false;
      
      try {
        const cookies = document.cookie;
        
        // Verificar que exista la cookie access_token
        if (!cookies.includes('access_token=')) {
          return false;
        }
        
        // Extraer el valor de la cookie access_token
        const accessTokenRegex = /(?:^|;\s*)access_token=([^;]+)/;
        const accessTokenMatch = cookies.match(accessTokenRegex);
        
        if (!accessTokenMatch || !accessTokenMatch[1]) {
          return false;
        }
        
        const accessToken = accessTokenMatch[1].trim();
        
        // Verificar que el token no esté vacío y tenga una longitud mínima razonable
        // Los tokens JWT típicamente tienen al menos 20 caracteres
        if (accessToken.length < 10) {
          return false;
        }
        
        // Verificar que no sea un valor de eliminación (cookie vacía)
        if (accessToken === '' || accessToken === 'deleted' || accessToken === 'null') {
          return false;
        }
        
        return true;
      } catch (error) {
        console.warn('[useOAuthSync][hasValidBackendCookie] ⚠️ Error verificando cookies', {
          error: error instanceof Error ? error.message : String(error),
        });
        return false;
      }
    };

    // Helper: Obtener endpoint de sincronización
    const getSyncEndpoint = (): string | null => {
      const backendUrl = process.env.NEXT_PUBLIC_TOTAL_BACKEND_URL;
      if (!backendUrl) return null;
      const baseUrl = backendUrl.replace(/\/$/, '');
      return `${baseUrl}/auth/oauth/sync`;
    };

    // Helper: Verificar si checkAuthStatusUseCaseThunk ya se ejecutó recientemente
    // Leer lastChecked directamente del store para obtener el valor más reciente
    const shouldRecheckAuth = (): boolean => {
      const currentState = store.getState();
      const currentLastChecked = currentState.auth.lastChecked;
      if (!currentLastChecked) {
        return true; // Nunca se ha verificado
      }
      const CACHE_DURATION = 15 * 1000; // 15 segundos (mismo que en auth.slice)
      const now = Date.now();
      const timeSinceLastCheck = now - currentLastChecked;
      return timeSinceLastCheck >= CACHE_DURATION;
    };

    // Helper: Sincronizar con backend
    const syncWithBackend = async (accessToken: string, cacheKey: string, now: number): Promise<void> => {
      const syncEndpoint = getSyncEndpoint();
      if (!syncEndpoint) {
        console.warn('[useOAuthSync][syncWithBackend] ⚠️ No sync endpoint configured');
        return;
      }

      try {
        const syncResponse = await fetch(syncEndpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          credentials: 'include',
          body: JSON.stringify({
            accessToken,
          }),
        });

        if (syncResponse.ok) {
          oauthSyncCache = {
            timestamp: now,
            pathname: cacheKey,
          };
          // Establecer flag de sync completado
          sessionStorage.setItem(OAUTH_SYNC_COMPLETED_FLAG, now.toString());
          // Solo re-ejecutar checkAuthStatusUseCaseThunk si no se ejecutó recientemente
          // Esto evita cambios innecesarios de authState que causan recargas
          if (shouldRecheckAuth()) {
            dispatch(checkAuthStatusUseCaseThunk());
          }
        } else if (syncResponse.status === 429) {
          // ✅ CRÍTICO: Detectar rate limit y establecer flag para evitar más intentos
          console.error('[useOAuthSync][syncWithBackend] ❌ Rate limit (429) detectado, deteniendo sincronización');
          // Establecer un flag temporal para evitar más intentos de sync
          const retryAfter = syncResponse.headers.get('Retry-After');
          const retryAfterSeconds = retryAfter ? parseInt(retryAfter, 10) : 60;
          const retryAfterTimestamp = now + (retryAfterSeconds * 1000);
          sessionStorage.setItem('oauth-sync-rate-limited', retryAfterTimestamp.toString());
          // No hacer más intentos de sync
          return;
        } else {
          // Sync failed - silently handle error
          // La sincronización se reintentará si es necesario
        }
      } catch (error) {
        console.error('[useOAuthSync][syncWithBackend] ❌ Exception during sync', {
          error: error instanceof Error ? error.message : String(error),
          stack: error instanceof Error ? error.stack : undefined,
        });
        // La sincronización se reintentará si es necesario
      } finally {
        // No-op: el estado isRunning se libera en el nivel superior
      }
    };

    // Helper: Procesar sesión de Supabase
    const processSupabaseSession = async (cacheKey: string, now: number): Promise<void> => {
      const supabase = createClient();
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.access_token) {
        console.warn('[useOAuthSync][processSupabaseSession] ⚠️ No Supabase session or access token');
        return;
      }

      const hasBackendCookie = hasValidBackendCookie();
      if (hasBackendCookie) {
        return;
      }
      setSyncAttempted(true);
      await syncWithBackend(session.access_token, cacheKey, now);
    };

    if (shouldSkipSync()) {
      setIsRunning(false);
      return;
    }

    const fromCallback = isFromOAuthCallback();
    const now = Date.now();
    const cacheKey = `${pathname}-${fromCallback}`;

    if (isCached(cacheKey, now)) {
      setIsRunning(false);
      return;
    }

    // Esperar según el origen de la navegación
    if (fromCallback) {
      await waitIfFromOAuthCallback();
    } else {
      await waitIfFromGeneral();
    }

    try {
      await processSupabaseSession(cacheKey, now);
    } catch (error: unknown) {
      // Log error for debugging but don't expose to user
      // La sincronización se reintentará en el siguiente ciclo si es necesario
      console.error('[useOAuthSync][syncOAuthSession] ❌ Error processing Supabase session:', {
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
      });
    } finally {
      // Liberar el guard al finalizar
      setIsRunning(false);
    }
  }, [pathname, dispatch, isGuestMode]);

  // Efecto para sincronizar sesión OAuth con el backend si es necesario
  useEffect(() => {
    const syncRefs = getSyncRefs();

    // ⚠️ IMPORTANTE: No sincronizar OAuth en modo invitado
    if (isGuestMode) {
      return;
    }

    // Guard: Evitar ejecuciones duplicadas para el mismo pathname
    if (syncRefs.lastPathname === pathname && syncRefs.isRunning) {
      return;
    }

    // Actualizar el pathname actual en el singleton
    setLastPathname(pathname);

    // Ejecutar sincronización cuando el componente se monta o cuando cambia el pathname
    // Esto asegura que se sincronice después de un login OAuth
    syncOAuthSession();
  }, [syncOAuthSession, isGuestMode, pathname]);
}
