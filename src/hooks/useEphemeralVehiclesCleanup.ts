/**
 * Hook para limpiar datos de vehículos efímeros cuando el usuario inicia sesión
 * 
 * Detecta cuando el usuario pasa de modo invitado a autenticado
 * y limpia todos los datos de vehículos efímeros de sessionStorage.
 * 
 * @module Hooks
 */

import { useEffect, useRef } from 'react';
import { useSelector } from 'react-redux';
import { useSearchParams } from 'next/navigation';
import type { RootState } from '@/store/store';
import { clearEphemeralVehiclesData } from '@/utils/ephemeralVehiclesStorage';

/**
 * Hook para limpiar datos de vehículos efímeros al iniciar sesión
 * 
 * Detecta cuando el usuario pasa de modo invitado a autenticado
 * y limpia automáticamente los datos de vehículos efímeros guardados
 * en sessionStorage.
 * 
 * @example
 * ```typescript
 * function AuthInitializer() {
 *   useAuthGuard();
 *   useEphemeralVehiclesCleanup();
 *   return null;
 * }
 * ```
 */
export function useEphemeralVehiclesCleanup() {
  const authState = useSelector((state: RootState) => state.auth.authState);
  const searchParams = useSearchParams();
  const hasCleanedRef = useRef(false);
  const previousAuthStateRef = useRef<string | null>(null);

  // Detectar modo invitado desde URL
  const isGuestModeFromUrl = searchParams.get('mode') === 'guest';

  useEffect(() => {
    // Solo ejecutar en el cliente
    if (typeof globalThis.window === 'undefined') return;

    const wasGuest = previousAuthStateRef.current === 'guest' || previousAuthStateRef.current === null;
    const isNowAuthenticated = authState === 'authenticated';
    const isNotGuestMode = !isGuestModeFromUrl;

    // Limpiar datos si:
    // 1. El usuario estaba en modo invitado (o es la primera vez)
    // 2. Ahora está autenticado
    // 3. No está en modo invitado desde la URL
    // 4. Aún no se ha limpiado en esta transición
    if (wasGuest && isNowAuthenticated && isNotGuestMode && !hasCleanedRef.current) {
      clearEphemeralVehiclesData();
      hasCleanedRef.current = true;
    }

    // Resetear el flag si el usuario vuelve a modo invitado
    if (authState === 'guest' || isGuestModeFromUrl) {
      hasCleanedRef.current = false;
    }

    // Actualizar el estado anterior
    previousAuthStateRef.current = authState;
  }, [authState, isGuestModeFromUrl]);
}

