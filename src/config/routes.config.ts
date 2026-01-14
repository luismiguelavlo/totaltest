/**
 * Configuración centralizada de rutas de la aplicación
 * Single Source of Truth para rutas protegidas y de autenticación
 * 
 * @module Config
 * @since 1.0.0
 */

/**
 * Rutas que requieren autenticación para acceder
 */
export const PROTECTED_ROUTES = [
  '/general',
  '/cart',
  '/profile',
  '/ai-chat',
  '/culture',
  '/request-appointment',
  '/turn-confirmation',
  '/confirmation-order',
] as const;

/**
 * Rutas de autenticación (login, registro, etc.)
 * Los usuarios autenticados no deberían acceder a estas rutas
 */
export const AUTH_ROUTES = [
  '/login-options',
  '/login',
  '/register',
  '/verification-code',
  '/login-with-code',
  '/reset',
] as const;

/**
 * Breakpoint para considerar un dispositivo como desktop (en píxeles)
 */
export const DESKTOP_BREAKPOINT = 1080;

/**
 * Nombre de la cookie que almacena el estado desktop del cliente
 * 
 * Esta cookie es seteada por el cliente (useDesktopDetection) y leída por el middleware.
 * Debe ser consistente en todos los archivos que la usan.
 */
export const DESKTOP_COOKIE_NAME = 'device-is-desktop';

/**
 * Tipo para rutas protegidas
 */
export type ProtectedRoute = typeof PROTECTED_ROUTES[number];

/**
 * Tipo para rutas de autenticación
 */
export type AuthRoute = typeof AUTH_ROUTES[number];

