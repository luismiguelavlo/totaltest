/**
 * Factory para crear middleware modular con Chain of Responsibility
 *
 * Implementa el patrón Chain of Responsibility para ejecutar handlers
 * en secuencia. Cada handler puede:
 * - Modificar el contexto compartido
 * - Detener la cadena retornando NextResponse
 * - Continuar con el siguiente handler
 *
 * @module Middleware
 * @since 1.0.0
 */

import { NextRequest, NextResponse } from 'next/server';
import type { MiddlewareContext, MiddlewareHandler, MiddlewareHandlerFactory } from './types';

/**
 * Crea un middleware modular ejecutando handlers en secuencia
 *
 * Implementa el patrón Chain of Responsibility donde cada handler:
 * 1. Recibe el contexto acumulado de handlers anteriores
 * 2. Puede modificar el contexto o retornar una respuesta
 * 3. Si retorna NextResponse, detiene la cadena
 * 4. Si retorna objeto, continúa con el siguiente handler
 *
 * @param handlers - Array de handlers o factory functions que retornan handlers
 * @returns Función middleware compatible con Next.js
 *
 * @example
 * ```typescript
 * export const middleware = createMiddleware([
 *   supabaseAuth(),      // Handler 1: Refresca sesión Supabase
 *   desktopDetector(),   // Handler 2: Detecta desktop
 *   routeProtection(),   // Handler 3: Maneja redirecciones
 * ]);
 * ```
 *
 * @example
 * ```typescript
 * // Handler que detiene la cadena (redirige)
 * const authGuard = () => async (context) => {
 *   if (!context.user) {
 *     return NextResponse.redirect('/login');
 *   }
 *   return { response: context.response };
 * };
 *
 * // Handler que continúa (agrega datos)
 * const logger = () => async (context) => {
 *   return { data: { logged: true } };
 * };
 * ```
 */
export function createMiddleware(
  handlers: (MiddlewareHandler | MiddlewareHandlerFactory)[]
): (request: NextRequest) => Promise<NextResponse> {
  return async (request: NextRequest): Promise<NextResponse> => {
    // Inicializar contexto base
    const context: MiddlewareContext = {
      request,
      response: NextResponse.next({ request }),
      pathname: request.nextUrl.pathname,
    };

    // Ejecutar handlers en secuencia
    for (const handlerOrFactory of handlers) {
      // Resolver handler (puede ser función directa o factory)
      // ✅ OPTIMIZADO: Detección mejorada de factory vs handler directo
      let handler: MiddlewareHandler;

      try {
        if (typeof handlerOrFactory === 'function') {
          // Si es función sin parámetros, es factory
          if (handlerOrFactory.length === 0) {
            handler = (handlerOrFactory as MiddlewareHandlerFactory)();
          } else {
            // Si tiene parámetros, es handler directo
            handler = handlerOrFactory as MiddlewareHandler;
          }
        } else {
          // No debería pasar, pero por seguridad
          continue;
        }
      } catch (error) {
        continue;
      }

      // Ejecutar handler con manejo de errores
      try {
        const result = await handler(context);

        // Si handler retorna NextResponse, detener cadena y retornar
        // Esto ocurre cuando hay una redirección o respuesta especial
        if (result instanceof NextResponse) {
          return result;
        }

        // Si handler retorna objeto, actualizar contexto y continuar
        if (result && typeof result === 'object') {
          // Actualizar response si fue modificada
          if (result.response) {
            context.response = result.response;
          }

          // Agregar datos al contexto
          if (result.data) {
            Object.assign(context, result.data);
          }
        }
      } catch (error) {
        // ✅ OPTIMIZADO: Manejo de errores - si un handler falla, continuar con siguiente
        // Esto previene que un error en un handler rompa toda la cadena
        //
        // NOTA: En edge runtime no podemos usar Sentry directamente, pero el error
        // será capturado por el error boundary del cliente si propaga.
        // Para logging en producción, considerar usar edge-compatible logging.
        // Continuar con siguiente handler en lugar de romper la app
        // Esto asegura que la app siga funcionando incluso si un handler falla
        continue;
      }
    }

    // Si ningún handler detuvo la cadena, retornar response final
    return context.response;
  };
}
