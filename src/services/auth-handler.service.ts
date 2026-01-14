/**
 * Servicio global para manejar expiración de tokens y logout automático
 *
 * Este servicio se usa desde interceptores de Axios para manejar
 * errores 401 de forma centralizada sin depender de React hooks.
 */

import { store } from '@/store/store';
import { logoutLocal, invalidateAuthCache } from '@/store/slices/auth.slice';

/**
 * Endpoints que pueden retornar 401 legítimamente y no deben
 * disparar logout automático
 */
const EXCLUDED_ENDPOINTS = [
  '/auth/login',
  '/auth/register',
  '/auth/verify-code',
  '/auth/request-code',
  '/auth/resend-code',
  '/auth/check-backend', // Endpoint interno de Next.js
  '/api/auth/check-backend', // Endpoint interno de Next.js (ruta completa)
];

/**
 * Verifica si un endpoint debe ser excluido del manejo automático de 401
 */
function shouldExcludeEndpoint(url: string | undefined): boolean {
  if (!url) return false;

  return EXCLUDED_ENDPOINTS.some((endpoint) => url.includes(endpoint));
}

/**
 * Verifica si la URL pertenece al backend principal
 * Solo manejamos 401 del backend, no de APIs externas (SCI, AI, etc.)
 */
function isBackendRequest(url: string | undefined): boolean {
  if (!url) return false;

  const backendBaseURL = process.env.NEXT_PUBLIC_TOTAL_BACKEND_URL ?? '';

  // Si no hay baseURL configurada, asumir que es del backend
  if (!backendBaseURL) {
    return true;
  }

  // Verificar si la URL contiene el baseURL del backend
  return url.includes(backendBaseURL);
}

/**
 * Limpia el cache de autenticación del middleware y todas las cookies
 * Como las cookies son httpOnly, creamos una API route para limpiarlas
 *
 * Esta función también intenta llamar al logout del backend para invalidar
 * la sesión en el servidor, incluso si no hay access_token en las cookies
 * (por si acaso hay una sesión activa en el backend que no se refleja en las cookies)
 */
async function clearMiddlewareCache(): Promise<void> {
  try {
    // Solo en cliente
    if (globalThis.window === undefined) {
      return;
    }

    // Llamar a API route que limpia todas las cookies y hace logout del backend
    // Esta ruta siempre intenta llamar al logout del backend, incluso si no hay access_token
    await fetch('/api/auth/clear-cache', {
      method: 'POST',
      credentials: 'include',
    });
  } catch (error) {
    // Si falla, no es crítico, el middleware detectará el 401 en la próxima request
    console.warn('Error al limpiar cache del middleware:', error);
  }
}

/**
 * Flag para prevenir múltiples llamadas simultáneas
 */
let isHandling401 = false;

/**
 * Constante para el breakpoint de desktop
 */
const DESKTOP_BREAKPOINT = 768;

/**
 * Verifica si estamos en desktop en la ruta raíz
 * Esto previene loops de redirección cuando el usuario no está autenticado
 */
function shouldSkipStateUpdate(): boolean {
  if (globalThis.window === undefined) {
    return false;
  }

  const currentPath = globalThis.window.location.pathname;
  const isDesktop = globalThis.window.innerWidth >= DESKTOP_BREAKPOINT;
  return isDesktop && currentPath === '/';
}

/**
 * Invalida el estado de autenticación en Redux y limpia el cache del middleware
 */
async function invalidateAuthState(): Promise<void> {
  store.dispatch(invalidateAuthCache());
  store.dispatch(logoutLocal());

  if (globalThis.window !== undefined) {
    await clearMiddlewareCache();
  }
}

/**
 * Verifica si debemos redirigir al usuario
 */
function shouldRedirect(): boolean {
  if (globalThis.window === undefined) {
    return false;
  }

  const currentPath = globalThis.window.location.pathname;
  const currentUrl = new URL(globalThis.window.location.href);
  const isGuestMode = currentUrl.searchParams.get('mode') === 'guest';

  // No redirigir si está en modo invitado
  if (isGuestMode) {
    return false;
  }

  // No redirigir si estamos en desktop en la ruta / (OutOfScreen)
  const isDesktop = globalThis.window.innerWidth >= DESKTOP_BREAKPOINT;
  if (isDesktop && currentPath === '/') {
    return false;
  }

  // Solo redirigir si no estamos ya en una ruta de auth
  const isAuthRoute =
    currentPath.startsWith('/login') ||
    currentPath.startsWith('/register') ||
    currentPath.startsWith('/verification-code');

  return !isAuthRoute;
}

/**
 * Realiza la redirección a /login-options
 */
function performRedirect(): void {
  if (globalThis.window !== undefined) {
    globalThis.window.location.href = '/login-options';
  }
}

/**
 * Maneja un error 401 detectado en cualquier request
 *
 * @param url - URL del request que falló (opcional, para logging)
 * @param redirect - Si debe redirigir a /login-options (default: true)
 */
export async function handle401Error(url?: string, redirect: boolean = true): Promise<void> {
  // Prevenir múltiples llamadas simultáneas
  if (isHandling401) {
    return;
  }

  isHandling401 = true;

  try {
    // 1. Verificar si es una request del backend (no APIs externas)
    if (!isBackendRequest(url)) {
      return; // No manejar 401 de APIs externas (SCI, AI, etc.)
    }

    // 2. Verificar si el endpoint debe ser excluido
    if (shouldExcludeEndpoint(url)) {
      return;
    }

    // 3. Verificar si debemos saltar la actualización de estado
    const skipStateUpdate = shouldSkipStateUpdate();

    // 4. Invalidar estado de autenticación (solo si no estamos en desktop en /)
    if (!skipStateUpdate) {
      await invalidateAuthState();
    }

    // 5. Redirigir si es necesario
    if (redirect && shouldRedirect()) {
      performRedirect();
    }
  } catch (error) {
    console.error('Error al manejar 401:', error);
  } finally {
    // Resetear flag después de un delay para permitir redirección
    setTimeout(() => {
      isHandling401 = false;
    }, 1000);
  }
}
