/**
 * Utilidad para detectar si el dispositivo es desktop en el servidor
 * 
 * Usa User-Agent y viewport-width header para determinar si es desktop.
 * Esta detección es básica y se complementa con detección precisa en el cliente.
 * 
 * @module Utils
 * @since 1.0.0
 */

import { DESKTOP_BREAKPOINT } from '@/config/routes.config';

/**
 * Detecta si el dispositivo es desktop basándose en headers del request
 * 
 * @param userAgent - User-Agent header del request
 * @param viewportWidth - Viewport-width header del request (opcional)
 * @returns true si el dispositivo es desktop, false en caso contrario
 * 
 * @example
 * ```typescript
 * const userAgent = request.headers.get('user-agent') || '';
 * const viewportWidth = request.headers.get('viewport-width');
 * const isDesktop = isDesktopServer(userAgent, viewportWidth);
 * ```
 */
export function isDesktopServer(
  userAgent: string | null,
  viewportWidth: string | null
): boolean {
  // Si hay viewport-width header y es >= breakpoint, es desktop
  if (viewportWidth) {
    const width = parseInt(viewportWidth, 10);
    if (!isNaN(width) && width >= DESKTOP_BREAKPOINT) {
      return true;
    }
  }
  
  // Si no hay user-agent, no podemos determinar (asumir móvil por seguridad)
  if (!userAgent) {
    return false;
  }
  
  // Verificar si es un sistema operativo de escritorio
  const isDesktopOS = /Windows|Macintosh|Linux/.test(userAgent);
  
  // Verificar si NO es un dispositivo móvil/tablet
  const isMobile = /Mobile|Android|iPhone|iPad|iPod|BlackBerry|Windows Phone/.test(userAgent);
  
  // Es desktop si es un OS de escritorio Y no es móvil
  return isDesktopOS && !isMobile;
}

