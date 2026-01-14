/**
 * Auth Middleware - Refactorizado con arquitectura modular
 *
 * Implementa Chain of Responsibility con módulos especializados:
 * - supabaseAuth: Refresca sesión Supabase
 * - desktopDetector: Detecta desktop desde cookie del cliente
 * - routeProtection: Maneja todas las redirecciones
 *
 * @module Middleware
 * @since 2.0.0
 */

import { createMiddleware } from '@/lib/middleware';
import { supabaseAuth } from '@/lib/middleware/supabase-auth';
import { desktopDetector } from '@/lib/middleware/desktop-detector';
import { routeProtection } from '@/lib/middleware/route-protection';

/**
 * Middleware modular con Chain of Responsibility
 *
 * Ejecuta handlers en secuencia:
 * 1. supabaseAuth() - Refresca sesión y agrega user al contexto
 * 2. desktopDetector() - Detecta desktop y agrega isDesktop al contexto
 * 3. routeProtection() - Usa { user, isDesktop } para manejar redirecciones
 */
export const middleware = createMiddleware([
  supabaseAuth(), // Solo refresca sesión Supabase
  desktopDetector(), // Solo detecta y marca flag desktop
  routeProtection(), // Solo maneja redirecciones
]);

/**
 * Matcher optimizado para solo incluir rutas que necesitan autenticación
 *
 * ✅ OPTIMIZADO: Solo ejecuta middleware en rutas relevantes:
 * - Rutas protegidas (portal, cart, profile, etc.)
 * - Rutas de autenticación (login, register, etc.)
 * - Página principal (/) para OutOfScreen
 * - Confirmation order
 * - Searcher validities
 *
 * Excluye:
 * - Assets estáticos (_next/static, _next/image, favicon.ico, imágenes)
 * - API routes (excluidas por defecto)
 */
export const config = {
  matcher: [
    /*
     * Rutas que requieren middleware:
     * - Rutas protegidas: /general, /cart, /profile, /ai-chat, /culture, etc.
     * - Rutas de auth: /login-options, /login, /register, etc.
     * - Página principal: / (para OutOfScreen)
     * - Confirmation order: /confirmation-order
     * - Searcher: /searcher-validities
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$|api/).*)',
  ],
};
