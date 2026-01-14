/**
 * Módulo de protección de rutas para middleware
 *
 * Responsabilidad única: Manejar todas las redirecciones basadas en:
 * - Estado de autenticación (Supabase y backend)
 * - Detección de desktop
 * - Tipo de ruta (protegida/auth)
 * - Modo invitado
 * - Estado del perfil
 *
 * Este módulo implementa 7 escenarios diferentes de redirección:
 * 1. Desktop + autenticado + protegida → `/`
 * 2. Desktop + auth route → `/`
 * 3. Desktop + `/` → permitir (OutOfScreen)
 * 4. Login-options sin cookie → permitir (PasswordGate)
 * 5. Protegida + no autenticado + guest → permitir
 * 6. Protegida + no autenticado + backend session → permitir
 * 7. Protegida + no autenticado → `/login-options`
 * 8. Autenticado + auth route → `/general` o `/register`
 *
 * @module Middleware
 * @since 1.0.0
 */

import { NextResponse } from 'next/server';
import { isProtectedRoute, isAuthRoute } from '@/utils/route-utils';
import { getCachedAuth } from './backend-auth-check';
import type { MiddlewareContext, MiddlewareHandlerFactory } from './types';

/**
 * Verifica si el usuario tiene sesión backend válida
 *
 * Usa cache de cookies para evitar fetch innecesario.
 * Si no hay cache válido, hace fetch a /api/auth/check-backend.
 *
 * @param context - Contexto del middleware con request
 * @returns true si tiene sesión backend válida, false en caso contrario
 */
async function checkBackendSession(context: MiddlewareContext): Promise<boolean> {
  const { request } = context;

  // 1. Intentar leer cache de cookie
  const cached = getCachedAuth(request);
  if (cached !== null) {
    return cached.authenticated;
  }

  // 2. Si no hay cache, hacer fetch a check-backend
  // La API route seteará la cookie para próximas requests
  try {
    const cookieHeader = request.headers.get('cookie') ?? '';
    const checkBackendUrl = new URL('/api/auth/check-backend', request.url);

    // ✅ OPTIMIZADO: Timeout de 15 segundos para evitar que se quede colgado
    // Balance entre dar margen a respuestas lentas y no bloquear requests por mucho tiempo
    // El middleware se ejecuta en cada request, por lo que un timeout muy alto puede afectar UX
    const controller = new AbortController();
    const timeoutId = setTimeout(() => {
      controller.abort();
    }, 15000);

    const checkResponse = await fetch(checkBackendUrl, {
      method: 'GET',
      headers: {
        Cookie: cookieHeader,
      },
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (checkResponse.ok) {
      try {
        const result = await checkResponse.json();
        return result.authenticated ?? false;
      } catch (jsonError) {
        return false;
      }
    }
  } catch (error) {
    // Si check falla (timeout, red, etc.), continuar con flujo normal (redirect to login)
    // Esto asegura que no rompemos la app si el endpoint no está disponible
  }

  return false;
}

/**
 * Handler de protección de rutas para middleware
 *
 * Maneja todas las redirecciones basadas en autenticación, desktop,
 * y tipo de ruta. Usa datos del contexto (user, isDesktop) seteados
 * por handlers anteriores.
 *
 * @returns Handler que procesa protección de rutas y redirecciones
 *
 * @example
 * ```typescript
 * export const middleware = createMiddleware([
 *   supabaseAuth(),      // Agrega user al contexto
 *   desktopDetector(),   // Agrega isDesktop al contexto
 *   routeProtection(),   // Usa { user, isDesktop } para redirecciones
 * ]);
 * ```
 */
export function routeProtection(): MiddlewareHandlerFactory {
  return () => {
    return async (context: MiddlewareContext) => {
      try {
        const { request, response, user, isDesktop, pathname } = context;

        // ============================================
        // VALIDACIÓN TEMPRANA: Modo invitado → permitir acceso sin protecciones
        // ============================================
        // ⚠️ CRÍTICO: Verificar modo invitado ANTES de cualquier otra protección
        // Si está en modo invitado, permitir acceso a todas las rutas sin aplicar otras validaciones
        const modeGuest = request.nextUrl.searchParams.get('mode') === 'guest';

        if (modeGuest) {
          return { response };
        }

        // Verificar tipo de rutas
        const isProtected = isProtectedRoute(pathname);
        const isAuth = isAuthRoute(pathname);

        // ============================================
        // ESCENARIO 1: Desktop + autenticado + protegida → `/`
        // ============================================
        // ⚠️ CRÍTICO: Usuario autenticado en desktop intentando acceder a rutas protegidas
        // BLOQUEAR ACCESO y redirigir a / para mostrar OutOfScreen
        // NOTA: Ya se validó modo invitado arriba, así que aquí no aplica
        if (isDesktop && user && isProtected) {
          const redirectUrl = request.nextUrl.clone();
          redirectUrl.pathname = '/';
          return NextResponse.redirect(redirectUrl);
        }

        // ============================================
        // ESCENARIO 2: Desktop + auth route → `/`
        // ============================================
        // Si es desktop y está intentando acceder a rutas de autenticación, redirigir a /
        // NOTA: Ya se validó modo invitado arriba, así que aquí no aplica
        if (isDesktop && isAuth) {
          const redirectUrl = request.nextUrl.clone();
          redirectUrl.pathname = '/';
          return NextResponse.redirect(redirectUrl);
        }

        // ============================================
        // ESCENARIO 3: Desktop + `/` → permitir (OutOfScreen)
        // ============================================
        // Si es desktop y está en /, NO redirigir a /login-options
        // Permitir que OutOfScreen se muestre
        if (isDesktop && pathname === '/') {
          return { response };
        }

        // ============================================
        // ESCENARIO 4: Login-options sin cookie → permitir (PasswordGate)
        // ============================================
        // Verificar acceso con contraseña para /login-options
        // Solo aplica si el usuario NO está autenticado (no en modo invitado)
        if (pathname === '/login-options' && !user) {
          const loginAccessCookie = request.cookies.get('login-access-granted');
          const hasAccessCookie = loginAccessCookie?.value === 'true';

          // Si no tiene la cookie de acceso, permitir que el componente PasswordGate maneje la solicitud
          // El middleware no bloquea, pero el componente verificará y mostrará el formulario
          // La cookie se establece cuando el usuario ingresa la contraseña correcta
          if (!hasAccessCookie) {
            // Permitir continuar para que el componente PasswordGate se muestre
            // No redirigir aquí, dejar que el componente maneje la UI
            return { response };
          }
        }

        // ============================================
        // ESCENARIO 5-7: Rutas protegidas sin autenticación Supabase
        // ============================================
        if (isProtected && !user) {
          // ESCENARIO 5: Modo invitado → permitir
          // NOTA: Ya se validó modo invitado al inicio, pero mantener aquí por redundancia
          // y para claridad del código. El early return arriba ya maneja este caso.
          // Este código nunca debería ejecutarse porque el early return lo maneja arriba,
          // pero lo dejamos como medida de seguridad adicional.

          // ESCENARIO 6: Verificar sesión backend (con cache)
          const backendAuthenticated = await checkBackendSession(context);

          if (backendAuthenticated) {
            // User has valid backend session, allow access
            return {
              response,
              data: {
                backendAuthenticated: true,
              },
            };
          }

          // ESCENARIO 7: No authentication found → `/login-options`
          // No authentication found (neither Supabase nor backend), redirect to login
          // IMPORTANTE: NO redirigir si es desktop y está en / (permitir que OutOfScreen se muestre)
          const shouldSkipRedirect = isDesktop && pathname === '/';

          if (shouldSkipRedirect) {
            // Skip redirect for desktop on /
          } else {
            const redirectUrl = request.nextUrl.clone();
            redirectUrl.pathname = '/login-options';
            // Preserve mode=guest parameter if it was in the original request
            const guestParam = request.nextUrl.searchParams.get('mode') === 'guest';
            if (guestParam) {
              redirectUrl.searchParams.set('mode', 'guest');
            }
            return NextResponse.redirect(redirectUrl);
          }
        }

        // ============================================
        // ESCENARIO 8: Autenticado + auth route → `/general` o `/register`
        // ============================================
        // If authenticated user tries to access login page, redirect based on profile status
        // IMPORTANTE: NO redirigir si ya está en /register (puede estar completando el registro)
        // NOTA: Ya se validó modo invitado al inicio, así que aquí no aplica si está en modo invitado
        if (isAuth && user && !pathname.startsWith('/register')) {
          const profileCompleted = user.user_metadata?.profile_completed === true;

          const redirectUrl = request.nextUrl.clone();

          if (profileCompleted) {
            redirectUrl.pathname = '/general';
          } else {
            redirectUrl.pathname = '/register?provider=google&mode=social';
          }

          return NextResponse.redirect(redirectUrl);
        }

        // Si ningún escenario aplica, continuar con la response normal
        return { response };
      } catch (error) {
        // En caso de error, permitir continuar para no romper la app
        // Esto es crítico: mejor permitir acceso que bloquear toda la aplicación
        return { response: context.response };
      }
    };
  };
}
