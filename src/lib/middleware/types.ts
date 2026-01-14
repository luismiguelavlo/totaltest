/**
 * Tipos y interfaces para el sistema de middleware modular
 *
 * Define los tipos compartidos para el patrón Chain of Responsibility
 * usado en la refactorización del middleware de autenticación.
 *
 * @module Middleware
 * @since 1.0.0
 */

import { NextRequest, NextResponse } from 'next/server';
import type { User } from '@supabase/supabase-js';

/**
 * Contexto compartido entre handlers del middleware
 *
 * Contiene el request, response y datos acumulados por los handlers anteriores.
 * Cada handler puede leer y modificar este contexto.
 */
export interface MiddlewareContext {
  /** Request original de Next.js */
  request: NextRequest;

  /** Response actual (puede ser modificada por handlers anteriores) */
  response: NextResponse;

  /** Usuario de Supabase (seteado por supabaseAuth) */
  user?: User | null;

  /** Flag de detección desktop (seteado por desktopDetector) */
  isDesktop?: boolean;

  /** Flag de autenticación backend (seteado por routeProtection) */
  backendAuthenticated?: boolean;

  /** Pathname de la ruta actual */
  pathname: string;

  /** Datos adicionales que los handlers pueden agregar */
  [key: string]: unknown;
}

/**
 * Resultado que puede retornar un handler del middleware
 *
 * Un handler puede:
 * - Retornar NextResponse para detener la cadena y redirigir
 * - Retornar MiddlewareResult para continuar con el siguiente handler
 */
export type MiddlewareResult =
  | NextResponse // Detener cadena y retornar respuesta
  | {
      /** Response actualizada (opcional) */
      response?: NextResponse;

      /** Datos para agregar al contexto (opcional) */
      data?: Partial<MiddlewareContext>;
    };

/**
 * Handler del middleware
 *
 * Función que procesa el contexto y retorna un resultado.
 * Puede modificar el contexto o retornar una respuesta para detener la cadena.
 *
 * @param context - Contexto compartido del middleware
 * @returns Resultado del procesamiento (NextResponse para detener, o objeto para continuar)
 *
 * @example
 * ```typescript
 * const myHandler: MiddlewareHandler = async (context) => {
 *   // Procesar contexto
 *   if (shouldRedirect) {
 *     return NextResponse.redirect('/login');
 *   }
 *
 *   // Continuar con siguiente handler
 *   return {
 *     data: { customData: 'value' }
 *   };
 * };
 * ```
 */
export type MiddlewareHandler = (context: MiddlewareContext) => Promise<MiddlewareResult> | MiddlewareResult;

/**
 * Factory function para crear un handler
 *
 * Permite que los handlers sean funciones que retornan handlers,
 * facilitando la inyección de dependencias y configuración.
 *
 * @example
 * ```typescript
 * const supabaseAuth = () => async (context) => {
 *   // Handler con configuración
 * };
 * ```
 */
export type MiddlewareHandlerFactory = () => MiddlewareHandler;
