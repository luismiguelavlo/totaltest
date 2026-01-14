/**
 * Módulo de autenticación Supabase para middleware
 *
 * Responsabilidad única: Refrescar sesión de Supabase y retornar usuario autenticado.
 *
 * Este módulo:
 * - Valida variables de entorno de Supabase
 * - Crea cliente Supabase con manejo de cookies del middleware
 * - Refresca token de autenticación
 * - Retorna usuario y response actualizada
 *
 * @module Middleware
 * @since 1.0.0
 */

import { createServerClient } from '@supabase/ssr';
import { NextResponse } from 'next/server';
import type { MiddlewareContext, MiddlewareHandlerFactory } from './types';

/**
 * Valida que las variables de entorno de Supabase sean válidas
 *
 * Verifica que no sean placeholders de Docker (empiezan con $)
 * y que no estén vacías.
 *
 * @param supabaseUrl - URL de Supabase
 * @param supabaseAnonKey - Anon key de Supabase
 * @returns true si ambas variables son válidas
 */
function validateSupabaseEnv(supabaseUrl: string | undefined, supabaseAnonKey: string | undefined): boolean {
  const isValidUrl = supabaseUrl && supabaseUrl.trim() !== '' && !supabaseUrl.startsWith('$');

  const isValidKey = supabaseAnonKey && supabaseAnonKey.trim() !== '' && !supabaseAnonKey.startsWith('$');

  return !!(isValidUrl && isValidKey);
}

/**
 * Handler de autenticación Supabase para middleware
 *
 * Refresca la sesión de Supabase y agrega el usuario al contexto.
 * Si las variables de entorno no son válidas, continúa sin autenticación.
 *
 * @returns Handler que procesa autenticación Supabase
 *
 * @example
 * ```typescript
 * export const middleware = createMiddleware([
 *   supabaseAuth(),  // Refresca sesión y agrega user al contexto
 *   // ... otros handlers
 * ]);
 * ```
 */
export function supabaseAuth(): MiddlewareHandlerFactory {
  return () => {
    return async (context: MiddlewareContext) => {
      const { request } = context;

      // Obtener variables de entorno
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

      // Validar variables de entorno
      if (!validateSupabaseEnv(supabaseUrl, supabaseAnonKey)) {
        // Si las variables no son válidas (son placeholders de Docker),
        // continuar sin autenticación de Supabase
        // Esto permite que la app funcione en desarrollo sin Supabase configurado
        return {
          response: context.response,
          data: {
            user: null,
          },
        };
      }

      // Inicializar response (se actualizará cuando Supabase setee cookies)
      let supabaseResponse = NextResponse.next({
        request,
      });

      // Crear cliente Supabase con manejo de cookies específico del middleware
      // En middleware, necesitamos actualizar la response cada vez que se setean cookies
      let supabase;
      try {
        supabase = createServerClient(supabaseUrl!, supabaseAnonKey!, {
          cookies: {
            getAll() {
              return request.cookies.getAll();
            },
            setAll(cookiesToSet) {
              try {
                // Actualizar cookies en el request (para uso interno)
                cookiesToSet.forEach(({ name, value }) => {
                  request.cookies.set(name, value);
                });

                // Crear nueva response con cookies actualizadas
                supabaseResponse = NextResponse.next({
                  request,
                });

                // Setear cookies en la response (para enviar al cliente)
                cookiesToSet.forEach(({ name, value, options }) => {
                  supabaseResponse.cookies.set(name, value, options);
                });
              } catch (cookieError) {
                // Error setting cookies - continuar sin actualizar cookies
              }
            },
          },
        });
      } catch (clientError) {
        // Continuar sin cliente Supabase
        return {
          response: context.response,
          data: {
            user: null,
          },
        };
      }

      // Refrescar token de autenticación
      // Esto también actualiza las cookies si el token fue refrescado
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();

        // Retornar response actualizada y usuario en el contexto
        return {
          response: supabaseResponse,
          data: {
            user,
          },
        };
      } catch (error) {
        // En caso de error, continuar sin usuario
        return {
          response: supabaseResponse,
          data: {
            user: null,
          },
        };
      }
    };
  };
}
