import { AlertTime, UserAlertTypesStatus } from '@/core/entities/alert.entity';
import { logger } from '@/utils/logger';

/**
 * Cache persistente para alertas del usuario
 * Utiliza localStorage para persistir entre recargas de página
 */

// Claves para localStorage
const USER_ALERT_TIME_CACHE_KEY = 'totalapp_user_alert_time_cache';
const USER_ALERT_TYPES_STATUS_CACHE_KEY = 'totalapp_user_alert_types_status_cache';

// Tiempo de expiración del cache (5 minutos)
// Similar a entitiesCache, los datos pueden cambiar cuando se crean/editan/eliminan alertas
const CACHE_EXPIRY_MS = 5 * 60 * 1000; // 5 minutos

interface CacheEntry<T> {
  data: T;
  timestamp: number;
}

// ==================== USER ALERT TIME ====================

/**
 * Obtiene el alert time del usuario del cache si existe y no ha expirado
 * @returns AlertTime o null si no hay cache válido
 */
export const getCachedUserAlertTime = (): AlertTime | null => {
  try {
    const cached = localStorage.getItem(USER_ALERT_TIME_CACHE_KEY);
    if (!cached) return null;

    const entry: CacheEntry<AlertTime | null> = JSON.parse(cached);
    const now = Date.now();

    // Verificar si el cache ha expirado
    if (now - entry.timestamp > CACHE_EXPIRY_MS) {
      localStorage.removeItem(USER_ALERT_TIME_CACHE_KEY);
      return null;
    }

    return entry.data;
  } catch (error) {
    // Si hay error al leer el cache, limpiarlo
    logger.error('Error al leer cache de user alert time', error, {
      component: 'alertsCache',
      action: 'getCachedUserAlertTime',
    });
    localStorage.removeItem(USER_ALERT_TIME_CACHE_KEY);
    return null;
  }
};

/**
 * Guarda el alert time del usuario en el cache
 * @param alertTime AlertTime a guardar (puede ser null)
 */
export const setCachedUserAlertTime = (alertTime: AlertTime | null): void => {
  try {
    const entry: CacheEntry<AlertTime | null> = {
      data: alertTime,
      timestamp: Date.now(),
    };
    localStorage.setItem(USER_ALERT_TIME_CACHE_KEY, JSON.stringify(entry));
  } catch (error) {
    logger.error('Error al guardar user alert time en cache', error, {
      component: 'alertsCache',
      action: 'setCachedUserAlertTime',
    });
  }
};

/**
 * Limpia el cache de user alert time
 */
export const clearUserAlertTimeCache = (): void => {
  try {
    localStorage.removeItem(USER_ALERT_TIME_CACHE_KEY);
  } catch (error) {
    logger.error('Error al limpiar cache de user alert time', error, {
      component: 'alertsCache',
      action: 'clearUserAlertTimeCache',
    });
  }
};

// ==================== USER ALERT TYPES STATUS ====================

/**
 * Obtiene el estado de tipos de alertas del usuario del cache si existe y no ha expirado
 * @returns UserAlertTypesStatus o null si no hay cache válido
 */
export const getCachedUserAlertTypesStatus = (): UserAlertTypesStatus | null => {
  try {
    const cached = localStorage.getItem(USER_ALERT_TYPES_STATUS_CACHE_KEY);
    if (!cached) return null;

    const entry: CacheEntry<UserAlertTypesStatus | null> = JSON.parse(cached);
    const now = Date.now();

    // Verificar si el cache ha expirado
    if (now - entry.timestamp > CACHE_EXPIRY_MS) {
      localStorage.removeItem(USER_ALERT_TYPES_STATUS_CACHE_KEY);
      return null;
    }

    return entry.data;
  } catch (error) {
    // Si hay error al leer el cache, limpiarlo
    logger.error('Error al leer cache de user alert types status', error, {
      component: 'alertsCache',
      action: 'getCachedUserAlertTypesStatus',
    });
    localStorage.removeItem(USER_ALERT_TYPES_STATUS_CACHE_KEY);
    return null;
  }
};

/**
 * Guarda el estado de tipos de alertas del usuario en el cache
 * @param status UserAlertTypesStatus a guardar (puede ser null)
 */
export const setCachedUserAlertTypesStatus = (status: UserAlertTypesStatus | null): void => {
  try {
    const entry: CacheEntry<UserAlertTypesStatus | null> = {
      data: status,
      timestamp: Date.now(),
    };
    localStorage.setItem(USER_ALERT_TYPES_STATUS_CACHE_KEY, JSON.stringify(entry));
  } catch (error) {
    logger.error('Error al guardar user alert types status en cache', error, {
      component: 'alertsCache',
      action: 'setCachedUserAlertTypesStatus',
    });
  }
};

/**
 * Limpia el cache de user alert types status
 */
export const clearUserAlertTypesStatusCache = (): void => {
  try {
    localStorage.removeItem(USER_ALERT_TYPES_STATUS_CACHE_KEY);
  } catch (error) {
    logger.error('Error al limpiar cache de user alert types status', error, {
      component: 'alertsCache',
      action: 'clearUserAlertTypesStatusCache',
    });
  }
};

// ==================== FUNCIONES COMBINADAS ====================

/**
 * Limpia el cache completo de alertas del usuario
 * Útil cuando se hace una operación CRUD (create, update, delete)
 */
export const clearAllAlertsCache = (): void => {
  clearUserAlertTimeCache();
  clearUserAlertTypesStatusCache();
};
