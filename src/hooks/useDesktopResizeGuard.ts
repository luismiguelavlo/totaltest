/**
 * Hook para prevenir bypass de seguridad cuando usuario expande ventana a desktop
 * 
 * Detecta cuando un usuario autenticado expande su ventana a tamaño desktop
 * mientras está en una ruta protegida, y redirige a / para mostrar OutOfScreen.
 * 
 * @module Hooks
 * @since 1.0.0
 */

import { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useDesktopDetection } from './useDesktopDetection';
import { isProtectedRoute } from '@/utils/route-utils';
import { useSelector } from 'react-redux';
import type { RootState } from '@/store/store';

/**
 * Hook para prevenir bypass de seguridad en resize
 * 
 * Detecta cuando usuario autenticado expande ventana a desktop
 * y redirige si está en ruta protegida.
 * 
 * @param isGuestMode - Si está en modo invitado, no aplicar guard
 * 
 * @example
 * ```typescript
 * const isGuestMode = searchParams.get('mode') === 'guest';
 * useDesktopResizeGuard(isGuestMode);
 * ```
 */
export function useDesktopResizeGuard(isGuestMode: boolean) {
  const router = useRouter();
  const pathname = usePathname();
  const { isDesktop, windowWidth } = useDesktopDetection();
  const authState = useSelector((state: RootState) => state.auth.authState);
  const user = useSelector((state: RootState) => state.auth.user);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (isGuestMode) return;

    // Solo aplicar guard si el usuario está autenticado
    if (authState !== 'authenticated' || !user) return;

    // Verificar si es desktop
    if (!isDesktop) return;

    // Verificar si está en ruta protegida
    const currentIsProtected = isProtectedRoute(pathname);

    // ⚠️ ESCENARIO CRÍTICO: Usuario autenticado en desktop en ruta protegida
    // Redirigir a / para mostrar OutOfScreen
    if (currentIsProtected || pathname !== '/') {
      router.replace('/');
    }
  }, [isDesktop, pathname, authState, user, router, isGuestMode, windowWidth]);
}

