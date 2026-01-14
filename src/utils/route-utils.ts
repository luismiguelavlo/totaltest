/**
 * Utilidades para verificación de rutas
 * 
 * Proporciona funciones helper para verificar si una ruta es protegida o de autenticación.
 * Usa las constantes centralizadas de routes.config.ts
 * 
 * @module Utils
 * @since 1.0.0
 */

import { PROTECTED_ROUTES, AUTH_ROUTES } from '@/config/routes.config';

/**
 * Verifica si una ruta es una ruta protegida (requiere autenticación)
 * 
 * @param pathname - Ruta a verificar (ej: '/general', '/cart/profile')
 * @returns true si la ruta es protegida, false en caso contrario
 * 
 * @example
 * ```typescript
 * const isProtected = isProtectedRoute('/general'); // true
 * const isProtected = isProtectedRoute('/home'); // false
 * ```
 */
export function isProtectedRoute(pathname: string): boolean {
  return PROTECTED_ROUTES.some(route => pathname.startsWith(route));
}

/**
 * Verifica si una ruta es una ruta de autenticación (login, registro, etc.)
 * 
 * @param pathname - Ruta a verificar (ej: '/login', '/register')
 * @returns true si la ruta es de autenticación, false en caso contrario
 * 
 * @example
 * ```typescript
 * const isAuth = isAuthRoute('/login'); // true
 * const isAuth = isAuthRoute('/general'); // false
 * ```
 */
export function isAuthRoute(pathname: string): boolean {
  return AUTH_ROUTES.some(route => pathname.startsWith(route));
}

