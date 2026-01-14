/**
 * Hook para manejar redirecciones basadas en estado de autenticación
 *
 * Centraliza toda la lógica de redirecciones basadas en:
 * - Estado de autenticación (authenticated/unauthenticated/loading)
 * - Tipo de ruta (protegida/auth)
 * - Detección de desktop
 * - Estado del perfil (completo/incompleto)
 *
 * @module Hooks
 * @since 1.0.0
 */

import { useEffect, useMemo, useCallback, useRef } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useSelector } from 'react-redux';
import type { RootState } from '@/store/store';
import { isProtectedRoute, isAuthRoute } from '@/utils/route-utils';
import { useDesktopDetection } from './useDesktopDetection';

/**
 * Hook para manejar redirecciones basadas en autenticación
 *
 * Maneja todas las redirecciones según el estado de autenticación,
 * tipo de ruta, y detección de desktop.
 *
 * @param isGuestMode - Si está en modo invitado, no aplicar redirecciones
 *
 * @example
 * ```typescript
 * const isGuestMode = searchParams.get('mode') === 'guest';
 * useAuthRedirects(isGuestMode);
 * ```
 */
export function useAuthRedirects(isGuestMode: boolean) {
  const router = useRouter();
  const pathname = usePathname();

  // ✅ FIX: Refs para rastrear cambios y prevenir redirecciones innecesarias
  const lastPathnameRef = useRef<string>(pathname);
  const lastAuthStateRef = useRef<string | null>(null);
  const hasNavigatedRef = useRef<boolean>(false);

  // Wrapper para router.replace
  const loggedReplace = useCallback(
    (...args: Parameters<typeof router.replace>) => {
      hasNavigatedRef.current = true;
      return router.replace(...args);
    },
    [router]
  );
  const { isDesktop } = useDesktopDetection();
  const authState = useSelector((state: RootState) => state.auth.authState);
  const user = useSelector((state: RootState) => state.auth.user);

  // Memoizar verificación de perfil completo
  const hasCompleteProfile = useMemo(
    () => !!(user?.fullName && user?.phoneNumber && user?.department),
    [user?.fullName, user?.phoneNumber, user?.department]
  );

  // Memoizar verificación de rutas
  const isProtected = useMemo(() => isProtectedRoute(pathname), [pathname]);

  const isAuth = useMemo(() => isAuthRoute(pathname), [pathname]);

  // ✅ FIX: Actualizar refs cuando pathname cambia (navegación del usuario)
  useEffect(() => {
    if (pathname !== lastPathnameRef.current) {
      lastPathnameRef.current = pathname;
      // Si el usuario navegó manualmente, resetear el flag
      if (hasNavigatedRef.current) {
        hasNavigatedRef.current = false;
      }
    }
  }, [pathname]);

  useEffect(() => {
    // ✅ FIX: Prevenir ejecuciones innecesarias cuando solo cambian user/hasCompleteProfile
    // pero el usuario ya está en una ruta protegida válida
    const isPathnameChange = pathname !== lastPathnameRef.current;
    const isAuthStateChange = authState !== lastAuthStateRef.current;

    // Si no hay cambio de ruta ni de estado de auth, y el usuario está en una ruta protegida válida,
    // no ejecutar lógica de redirección (evita redirecciones cuando user/hasCompleteProfile cambian)
    if (!isPathnameChange && !isAuthStateChange && isProtected && !isAuth && authState === 'authenticated') {
      return;
    }

    // Actualizar refs
    lastPathnameRef.current = pathname;
    lastAuthStateRef.current = authState;

    // Helper: Verificar condiciones iniciales (early returns)
    const shouldSkipRedirects = (): boolean => {
      if (globalThis.window === undefined) {
        return true;
      }
      if (isGuestMode) {
        return true;
      }
      if (isDesktop && pathname === '/') {
        return true;
      }
      if (authState === 'loading') {
        return true;
      }
      // ✅ CRÍTICO: No redirigir cuando hay rate limit para evitar bucles infinitos
      if (authState === 'rate_limited') {
        return true;
      }
      return false;
    };

    // Helper: Manejar redirecciones para rutas de registro
    const handleRegisterRoute = (): boolean => {
      if (!pathname.startsWith('/register')) return false;

      if (isDesktop) {
        loggedReplace('/');
        return true;
      }

      if (authState === 'authenticated' && user && hasCompleteProfile) {
        loggedReplace('/general');
        return true;
      }

      return true; // Permitir que el usuario complete el registro
    };

    // Helper: Manejar redirecciones para usuarios autenticados
    const handleAuthenticatedUser = (): boolean => {
      if (authState !== 'authenticated' || !user) {
        return false;
      }

      // ✅ FIX CRÍTICO: Si el usuario ya está en una ruta protegida válida (no auth),
      // NO redirigir. Esto previene redirecciones que cortan la experiencia del usuario
      // cuando navega a /profile, /cart, etc. después del login OAuth
      // Esta verificación debe ser PRIMERA para evitar redirecciones no deseadas
      if (isProtected && !isAuth) {
        // Usuario autenticado en ruta protegida válida → permitir acceso
        // NO redirigir incluso si cambian user o hasCompleteProfile después
        return false;
      }

      if (isDesktop && isProtected) {
        // Solo redirigir si no estás ya en la ruta destino
        if (pathname !== '/') {
          loggedReplace('/');
          return true;
        }
        return false;
      }

      if (isAuth) {
        // ✅ CRÍTICO: Verificar perfil completo antes de redirigir desde rutas de auth
        // Si el perfil no está completo (ej: usuario recién registrado con OAuth),
        // NO redirigir y permitir que complete el registro
        // Esto previene redirecciones prematuras cuando el usuario recarga en /register
        if (!hasCompleteProfile) {
          return false; // No redirigir, permitir que el usuario complete el registro
        }

        const targetPath = isDesktop ? '/' : '/general';
        // Solo redirigir si no estás ya en la ruta destino
        // Esto evita recargas innecesarias cuando authState cambia
        if (pathname !== targetPath) {
          loggedReplace(targetPath);
          return true;
        }
        return false;
      }

      return false;
    };

    // Helper: Manejar casos especiales de desktop
    const handleDesktopSpecialCases = (): boolean => {
      if (!isDesktop) return false;

      // Si estamos en desktop, siempre redirigir desde /login-options a /
      if (pathname === '/login-options') {
        loggedReplace('/');
        return true;
      }

      // Si estamos en desktop en /, NO hacer nada (permitir que OutOfScreen se muestre)
      // Esto previene loops de redirección
      if (pathname === '/') {
        return true; // Retornar true para evitar otras redirecciones
      }

      return false;
    };

    // Helper: Manejar redirecciones para usuarios no autenticados
    const handleUnauthenticatedUser = (): void => {
      if (authState !== 'unauthenticated') return;

      // Si estamos en desktop en /, NO hacer nada (permitir que OutOfScreen se muestre)
      // Esto previene loops de redirección
      if (isDesktop && pathname === '/') {
        return;
      }

      if (isProtected && !isDesktop) {
        loggedReplace('/login-options');
        return;
      }

      if (isProtected && isDesktop) {
        loggedReplace('/');
        return;
      }

      if (!isProtected && isDesktop && pathname !== '/' && isAuth) {
        loggedReplace('/');
      }
    };

    if (shouldSkipRedirects()) {
      return;
    }

    if (handleRegisterRoute()) {
      return;
    }

    if (handleAuthenticatedUser()) {
      return;
    }

    if (handleDesktopSpecialCases()) {
      return;
    }

    handleUnauthenticatedUser();
  }, [authState, user, pathname, isDesktop, isAuth, hasCompleteProfile, isProtected, isGuestMode, loggedReplace]);
}
