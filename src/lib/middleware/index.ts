/**
 * Exportaciones del módulo de middleware
 * 
 * @module Middleware
 * @since 1.0.0
 */

export { createMiddleware } from './factory';
export { supabaseAuth } from './supabase-auth';
export { desktopDetector } from './desktop-detector';
export { routeProtection } from './route-protection';
export {
  getCachedAuth,
  setCachedAuth,
  clearCachedAuth,
  BACKEND_AUTH_COOKIE_NAME,
} from './backend-auth-check';
export type {
  MiddlewareContext,
  MiddlewareHandler,
  MiddlewareHandlerFactory,
  MiddlewareResult,
} from './types';

