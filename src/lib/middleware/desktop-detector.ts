/**
 * Módulo de detección de desktop para middleware
 *
 * Responsabilidad única: Detectar si el dispositivo es desktop.
 *
 * Este módulo:
 * - Lee cookie `device-is-desktop` seteada por el cliente (más precisa)
 * - Usa fallback a detección servidor solo en primera carga (cuando no hay cookie)
 * - Retorna flag `isDesktop` en el contexto para uso en routeProtection
 *
 * @module Middleware
 * @since 1.0.0
 */

import { isDesktopServer } from '@/utils/device-detector';
import { DESKTOP_COOKIE_NAME } from '@/config/routes.config';
import type { MiddlewareContext, MiddlewareHandlerFactory } from './types';

/**
 * Lee el estado desktop desde la cookie del cliente
 *
 * @param cookieValue - Valor de la cookie device-is-desktop
 * @returns true si es desktop, false si no, null si no está presente
 */
function getDesktopFromCookie(cookieValue: string | undefined): boolean | null {
  if (!cookieValue) {
    return null;
  }

  // La cookie puede ser "true" o "false" como string
  return cookieValue === 'true';
}

/**
 * Handler de detección desktop para middleware
 *
 * Prioridad de detección:
 * 1. Cookie del cliente (más precisa, seteada por useDesktopDetection)
 * 2. Fallback a detección servidor (solo si no hay cookie - primera carga)
 *
 * @returns Handler que detecta desktop y agrega isDesktop al contexto
 *
 * @example
 * ```typescript
 * export const middleware = createMiddleware([
 *   supabaseAuth(),
 *   desktopDetector(),  // Detecta desktop y agrega isDesktop al contexto
 *   routeProtection(),  // Usa isDesktop del contexto
 * ]);
 * ```
 *
 * @remarks
 * En la primera carga, el cliente aún no ha seteado la cookie, por lo que
 * se usa detección servidor como fallback. En requests subsecuentes, la
 * cookie del cliente (más precisa) será usada.
 */
export function desktopDetector(): MiddlewareHandlerFactory {
  return () => {
    return async (context: MiddlewareContext) => {
      const { request } = context;

      // 1. Intentar leer cookie del cliente (más precisa)
      let isDesktop: boolean;
      let desktopCookie;
      let isDesktopFromCookie: boolean | null = null;

      try {
        desktopCookie = request.cookies.get(DESKTOP_COOKIE_NAME);
        isDesktopFromCookie = getDesktopFromCookie(desktopCookie?.value);

        if (isDesktopFromCookie === null) {
          // 2. Fallback: Detección servidor (solo primera carga cuando no hay cookie)
          // Esto ocurre en la primera request antes de que el cliente setee la cookie
          const userAgent = request.headers.get('user-agent');
          const viewportWidth = request.headers.get('viewport-width');

          try {
            isDesktop = isDesktopServer(userAgent, viewportWidth);
          } catch (detectionError) {
            // Fallback seguro: asumir no desktop si falla la detección
            isDesktop = false;
          }
        } else {
          // Usar valor de la cookie (más preciso, viene del cliente)
          isDesktop = isDesktopFromCookie;
        }
      } catch (error) {
        // Fallback seguro: asumir no desktop si hay error
        isDesktop = false;
      }

      // Retornar isDesktop en el contexto para uso en routeProtection
      return {
        response: context.response,
        data: {
          isDesktop,
        },
      };
    };
  };
}
