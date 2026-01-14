/**
 * Hook principal para manejo de autenticación y redirecciones
 * 
 * Combina todos los hooks especializados para proporcionar
 * un guard de autenticación completo y optimizado.
 * 
 * @module Hooks
 * @since 1.0.0
 */

import { useEffect, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { useDispatch } from 'react-redux';
import type { AppDispatch } from '@/store/store';
import { checkAuthStatusUseCaseThunk } from '@/store/slices/auth.slice';
import { useOAuthSync } from './useOAuthSync';
import { useDesktopResizeGuard } from './useDesktopResizeGuard';
import { useAuthRedirects } from './useAuthRedirects';

// Variable global para asegurar que solo se ejecute una vez la verificación inicial
let initialAuthCheckExecuted = false;

/**
 * Hook principal para guard de autenticación
 * 
 * Combina:
 * - Verificación inicial de autenticación
 * - Sincronización OAuth
 * - Guard de resize desktop
 * - Redirecciones basadas en auth
 * 
 * @example
 * ```typescript
 * function AuthGuard() {
 *   useAuthGuard();
 *   return null;
 * }
 * ```
 */
export function useAuthGuard() {
  const dispatch = useDispatch<AppDispatch>();
  const searchParams = useSearchParams();
  const hasInitialCheckRef = useRef(false);

  // Detectar modo invitado
  const isGuestMode = searchParams.get('mode') === 'guest';

  // Verificación inicial: solo una vez al montar
  useEffect(() => {
    if (hasInitialCheckRef.current || initialAuthCheckExecuted) {
      return;
    }
    hasInitialCheckRef.current = true;
    initialAuthCheckExecuted = true;
    
    // Ejecutar verificación inicial de autenticación
    dispatch(checkAuthStatusUseCaseThunk());
  }, [dispatch]);

  // Sincronización OAuth (con cache inteligente)
  useOAuthSync(isGuestMode);

  // Guard de resize desktop (previene bypass)
  useDesktopResizeGuard(isGuestMode);

  // Redirecciones basadas en auth
  useAuthRedirects(isGuestMode);
}

