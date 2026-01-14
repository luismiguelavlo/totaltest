/**
 * Utilidad para detectar y normalizar el proveedor OAuth desde los metadatos de Supabase
 * 
 * Esta función centraliza la lógica de detección de proveedores OAuth para evitar
 * duplicación de código y asegurar consistencia en toda la aplicación.
 */

import type { User } from '@supabase/supabase-js';

export type OAuthProvider = 'google' | 'facebook' | 'apple';

/**
 * Detecta el proveedor OAuth desde los metadatos del usuario de Supabase
 * 
 * @param user - Usuario de Supabase con metadatos
 * @returns Proveedor OAuth normalizado ('google', 'facebook', 'apple')
 * 
 * @example
 * ```typescript
 * const { data: { user } } = await supabase.auth.getUser();
 * if (user) {
 *   const provider = detectOAuthProvider(user);
 *   console.log('Provider detectado:', provider);
 * }
 * ```
 */
export const detectOAuthProvider = (user: User): OAuthProvider => {
  // Prioridad 1: app_metadata.provider (más confiable, viene de Supabase)
  const appMetadataProvider = user.app_metadata?.provider;
  
  // Prioridad 2: user_metadata.provider (puede venir del proveedor OAuth)
  const userMetadataProvider = user.user_metadata?.provider;
  
  // Prioridad 3: user_metadata.iss (puede contener información del proveedor)
  const issuer = user.user_metadata?.iss;
  
  // Detectar desde app_metadata primero
  if (appMetadataProvider) {
    return normalizeProvider(appMetadataProvider);
  }
  
  // Detectar desde user_metadata
  if (userMetadataProvider) {
    return normalizeProvider(userMetadataProvider);
  }
  
  // Intentar detectar desde issuer
  if (issuer) {
    if (issuer.includes('google')) {
      return 'google';
    }
    if (issuer.includes('facebook')) {
      return 'facebook';
    }
    if (issuer.includes('apple')) {
      return 'apple';
    }
  }
  
  // Fallback a google (default más común)
  return 'google';
};

/**
 * Normaliza un string de provider a uno de los tipos válidos
 * 
 * @param provider - String del provider (puede venir en diferentes formatos)
 * @returns Provider normalizado
 */
const normalizeProvider = (provider: string | undefined): OAuthProvider => {
  if (!provider) {
    return 'google';
  }
  
  const lowerProvider = provider.toLowerCase().trim();
  
  if (lowerProvider === 'facebook' || lowerProvider.includes('facebook')) {
    return 'facebook';
  }
  
  if (lowerProvider === 'apple' || lowerProvider.includes('apple')) {
    return 'apple';
  }
  
  // Default a google (incluye 'google', 'google-oauth2', etc.)
  return 'google';
};

