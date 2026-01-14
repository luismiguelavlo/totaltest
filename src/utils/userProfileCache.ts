/**
 * Cache para el perfil del usuario autenticado
 * Utiliza memoria + sessionStorage para evitar llamadas HTTP duplicadas
 * 
 * NOTA: Usa sessionStorage (no localStorage) porque es información sensible
 * que solo debe persistir durante la sesión del usuario.
 * 
 * El cache NO expira por tiempo, solo se limpia cuando:
 * - El usuario actualiza su perfil (se actualiza automáticamente)
 * - El usuario cierra sesión (se limpia en useLogout)
 */

import { UserProfile } from "@/core/entities/auth.entity";
import { logger } from "@/utils/logger";

const STORAGE_KEY = "totalapp_user_profile_cache";

interface UserProfileCacheEntry {
  data: UserProfile;
  cachedAt: number;
}

// Cache en memoria para acceso rápido
let profileCache: UserProfileCacheEntry | null = null;

/**
 * Obtiene el perfil del cache si existe
 * - Primero busca en memoria
 * - Si no está, busca en sessionStorage
 * 
 * @returns Perfil del usuario o null si no existe
 */
/**
 * Carga el perfil desde sessionStorage
 */
const loadFromSessionStorage = (): UserProfileCacheEntry | null => {
  if (typeof window === "undefined" || typeof sessionStorage === "undefined") {
    return null;
  }

  try {
    const stored = sessionStorage.getItem(STORAGE_KEY);
    if (!stored) {
      return null;
    }

    const entry = JSON.parse(stored) as UserProfileCacheEntry;
    profileCache = entry;
    return entry;
  } catch (parseError: unknown) {
    logger.error('Error al parsear perfil desde sessionStorage', parseError, {
      component: 'userProfileCache',
      action: 'loadFromSessionStorage',
    });
    sessionStorage.removeItem(STORAGE_KEY);
    return null;
  }
};

export const getCachedUserProfile = (): UserProfile | null => {
  // 1. Primero buscar en memoria
  let entry: UserProfileCacheEntry | null = profileCache;
  
  // 2. Si no está en memoria, buscar en sessionStorage
  if (!entry) {
    try {
      entry = loadFromSessionStorage();
    } catch (storageError: unknown) {
      logger.error('Error al acceder a sessionStorage para perfil de usuario', storageError, {
        component: 'userProfileCache',
        action: 'getCachedUserProfile',
      });
    }
  }
  
  // 3. Si no hay entrada, retornar null
  if (!entry) {
    return null;
  }
  
  // 4. Retornar los datos del cache (sin verificar expiración por tiempo)
  return entry.data;
};

/**
 * Guarda el perfil en el cache
 * - Guarda en memoria para acceso rápido
 * - Guarda en sessionStorage para persistencia entre recargas
 * - Agrega timestamp cachedAt automáticamente (solo para referencia, no para expiración)
 * 
 * @param profile - Perfil del usuario a guardar
 */
export const setCachedUserProfile = (profile: UserProfile): void => {
  const entry: UserProfileCacheEntry = {
    data: profile,
    cachedAt: Date.now(),
  };
  
  // Guardar en memoria para acceso rápido
  profileCache = entry;
  
  // Guardar en sessionStorage para persistencia
  try {
    if (typeof window !== "undefined" && typeof sessionStorage !== "undefined") {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(entry));
    }
  } catch (error: unknown) {
    logger.error('Error al guardar perfil de usuario en sessionStorage', error, {
      component: 'userProfileCache',
      action: 'setCachedUserProfile',
    });
  }
};

/**
 * Limpia el cache del perfil de usuario
 * Útil cuando se actualiza el perfil o el usuario cierra sesión
 */
export const clearUserProfileCache = (): void => {
  // Limpiar de memoria
  profileCache = null;
  
  // Limpiar de sessionStorage
  try {
    if (typeof window !== "undefined" && typeof sessionStorage !== "undefined") {
      sessionStorage.removeItem(STORAGE_KEY);
    }
  } catch (error: unknown) {
    logger.error('Error al limpiar cache de perfil de usuario', error, {
      component: 'userProfileCache',
      action: 'clearUserProfileCache',
    });
  }
};

