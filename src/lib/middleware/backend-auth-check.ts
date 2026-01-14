/**
 * Módulo de cache para verificación de autenticación backend
 *
 * Implementa cache basado en cookies para reemplazar el cache en memoria.
 * Esto permite que el cache funcione en entornos serverless donde el cache
 * en memoria no se comparte entre instancias.
 *
 * @module Middleware
 * @since 1.0.0
 */

import { NextRequest, NextResponse } from 'next/server';

/**
 * Nombre de la cookie que almacena el cache de autenticación backend
 */
export const BACKEND_AUTH_COOKIE_NAME = 'backend-auth-check';

/**
 * Duración del cache en milisegundos (30 segundos)
 */
const CACHE_DURATION_MS = 30 * 1000; // 30 segundos

/**
 * Duración de la cookie en segundos (30 segundos)
 */
const COOKIE_MAX_AGE = 30; // 30 segundos

/**
 * Estructura de datos almacenada en la cookie
 */
interface BackendAuthCache {
  authenticated: boolean;
  timestamp: number;
}

/**
 * Lee el cache de autenticación backend desde la cookie
 *
 * @param request - Request de Next.js con cookies
 * @returns Objeto con `authenticated` y `timestamp` si el cache es válido, null si no existe o expiró
 *
 * @example
 * ```typescript
 * const cached = getCachedAuth(request);
 * if (cached && cached.authenticated) {
 *   // Usuario autenticado según cache
 * }
 * ```
 */
export function getCachedAuth(request: NextRequest): BackendAuthCache | null {
  const cookie = request.cookies.get(BACKEND_AUTH_COOKIE_NAME);

  if (!cookie || !cookie.value) {
    return null;
  }

  try {
    const cache: BackendAuthCache = JSON.parse(cookie.value);
    const now = Date.now();

    // Verificar que el cache tenga la estructura correcta
    if (typeof cache.authenticated !== 'boolean' || typeof cache.timestamp !== 'number') {
      return null;
    }

    // Verificar si el cache es válido (no expirado)
    if (now - cache.timestamp >= CACHE_DURATION_MS) {
      // Cache expirado
      return null;
    }

    return cache;
  } catch {
    // Si hay error parseando JSON, retornar null
    return null;
  }
}

/**
 * Setea el cache de autenticación backend en una cookie
 *
 * @param response - Response de Next.js donde se seteará la cookie
 * @param authenticated - Estado de autenticación (true/false)
 *
 * @example
 * ```typescript
 * const response = NextResponse.json({ authenticated: true });
 * setCachedAuth(response, true);
 * return response;
 * ```
 */
export function setCachedAuth(response: NextResponse, authenticated: boolean): void {
  const cache: BackendAuthCache = {
    authenticated,
    timestamp: Date.now(),
  };

  // Serializar cache a JSON y setear en cookie
  const cookieValue = JSON.stringify(cache);

  response.cookies.set(BACKEND_AUTH_COOKIE_NAME, cookieValue, {
    httpOnly: true, // No accesible desde JavaScript (seguridad)
    secure: process.env.NODE_ENV === 'production', // Solo HTTPS en producción
    sameSite: 'lax', // Protección CSRF
    maxAge: COOKIE_MAX_AGE, // 30 segundos
    path: '/', // Disponible en toda la app
  });
}

/**
 * Limpia el cache de autenticación backend (elimina la cookie)
 *
 * Útil cuando el usuario cierra sesión o hay un error de autenticación.
 *
 * @param response - Response de Next.js donde se eliminará la cookie
 *
 * @example
 * ```typescript
 * const response = NextResponse.redirect('/login');
 * clearCachedAuth(response);
 * return response;
 * ```
 */
export function clearCachedAuth(response: NextResponse): void {
  response.cookies.delete(BACKEND_AUTH_COOKIE_NAME);
}
