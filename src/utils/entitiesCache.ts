import { UserVehicle, VehicleInfoByPlate } from '@/core/entities/vehicle.entity';
import { ImmovableWithRemindersDTO } from '@/core/entities/immovable.entity';
import { PaymentCalendar } from '@/core/entities/payment-calendar.entity';
import { logger } from '@/utils/logger';

/**
 * Cache persistente para vehículos e inmuebles del usuario
 * Utiliza localStorage para persistir entre recargas de página
 */

// Claves para localStorage
const VEHICLES_CACHE_KEY = 'totalapp_vehicles_cache';
const IMMOVABLES_CACHE_KEY = 'totalapp_immovables_cache';
const PAYMENT_CALENDAR_CACHE_KEY = 'totalapp_payment_calendar_cache';
const VEHICLE_INFO_BY_PLATE_CACHE_KEY = 'totalapp_vehicle_info_by_plate_cache';

// Tiempo de expiración del cache (5 minutos para vehículos e inmuebles)
// Reducido de 24 horas porque los datos pueden cambiar cuando se crean/editan/eliminan entidades
const CACHE_EXPIRY_MS = 5 * 60 * 1000; // 5 minutos
// Tiempo de expiración más corto para payment-calendar (5 minutos)
// porque los datos cambian más frecuentemente (pagos, actualizaciones de vigencias)
const PAYMENT_CALENDAR_CACHE_EXPIRY_MS = 5 * 60 * 1000;

interface CacheEntry<T> {
  data: T;
  timestamp: number;
}

// ==================== VEHÍCULOS ====================

/**
 * Obtiene los vehículos del cache si existen y no han expirado
 * @returns Array de vehículos o null si no hay cache válido
 */
export const getCachedVehicles = (): UserVehicle[] | null => {
  try {
    const cached = localStorage.getItem(VEHICLES_CACHE_KEY);
    if (!cached) return null;

    const entry: CacheEntry<UserVehicle[]> = JSON.parse(cached);
    const now = Date.now();

    // Verificar si el cache ha expirado
    if (now - entry.timestamp > CACHE_EXPIRY_MS) {
      localStorage.removeItem(VEHICLES_CACHE_KEY);
      return null;
    }

    // ✨ Convertir Date objects a strings (UserVehicle espera strings)
    // JSON.parse siempre devuelve strings para fechas, pero verificamos por si acaso
    
    /**
     * Helper function para convertir un valor de fecha a string ISO
     * @param value - Valor que puede ser Date, string o cualquier otro tipo
     * @returns String ISO de la fecha
     */
    const convertDateValueToString = (value: unknown): string => {
      if (value instanceof Date) {
        return value.toISOString();
      }
      if (typeof value === 'string') {
        return value;
      }
      return new Date().toISOString();
    };

    return entry.data.map((vehicle) => {
      const createdAtValue = vehicle.createdAt as unknown;
      const updatedAtValue = vehicle.updatedAt as unknown;

      return {
        ...vehicle,
        createdAt: convertDateValueToString(createdAtValue),
        updatedAt: convertDateValueToString(updatedAtValue),
      };
    });
  } catch (error) {
    // Si hay error al leer el cache, limpiarlo
    logger.error('Error al leer cache de vehículos', error, {
      component: 'entitiesCache',
      action: 'getCachedVehicles',
    });
    localStorage.removeItem(VEHICLES_CACHE_KEY);
    return null;
  }
};

/**
 * Guarda los vehículos en el cache
 * @param vehicles Array de vehículos a guardar
 */
export const setCachedVehicles = (vehicles: UserVehicle[]): void => {
  try {
    const entry: CacheEntry<UserVehicle[]> = {
      data: vehicles,
      timestamp: Date.now(),
    };
    localStorage.setItem(VEHICLES_CACHE_KEY, JSON.stringify(entry));
  } catch (error: unknown) {
    // ✅ MEJORADO: Manejar QuotaExceededError específicamente
    // Si localStorage está lleno, intentar guardar solo los últimos vehículos
    if (error instanceof Error && error.name === 'QuotaExceededError') {
      try {
        // Intentar guardar solo los últimos 20 vehículos (más recientes)
        const MAX_CACHED_VEHICLES = 20;
        const recentVehicles = vehicles.slice(-MAX_CACHED_VEHICLES);
        const entry: CacheEntry<UserVehicle[]> = {
          data: recentVehicles,
          timestamp: Date.now(),
        };
        localStorage.setItem(VEHICLES_CACHE_KEY, JSON.stringify(entry));
        logger.warn('Cache lleno, se guardaron solo los últimos vehículos', {
          component: 'entitiesCache',
          action: 'setCachedVehicles',
          totalVehicles: vehicles.length,
          savedVehicles: recentVehicles.length,
        });
      } catch (retryError: unknown) {
        // Si aún falla, limpiar todo el cache y guardar solo los nuevos
        try {
          localStorage.removeItem(VEHICLES_CACHE_KEY);
          const entry: CacheEntry<UserVehicle[]> = {
            data: vehicles.slice(-10), // Guardar solo últimos 10 si el cache está muy lleno
            timestamp: Date.now(),
          };
          localStorage.setItem(VEHICLES_CACHE_KEY, JSON.stringify(entry));
          logger.warn('Cache limpiado y se guardaron solo los últimos 10 vehículos', {
            component: 'entitiesCache',
            action: 'setCachedVehicles',
          });
        } catch (finalError: unknown) {
          // Si todo falla, limpiar cache completamente
          clearVehiclesCache();
          logger.error('No se pudo guardar en cache, cache limpiado completamente', finalError, {
            component: 'entitiesCache',
            action: 'setCachedVehicles',
          });
        }
      }
    } else {
      // Otros errores se manejan normalmente
      logger.error('Error al guardar vehículos en cache', error, {
        component: 'entitiesCache',
        action: 'setCachedVehicles',
      });
    }
  }
};


/**
 * Remueve un vehículo del cache (al eliminar)
 * @param vehicleId ID del vehículo a remover
 */
export const removeVehicleFromCache = (vehicleId: string): void => {
  try {
    const cached = getCachedVehicles();

    if (cached) {
      const filtered = cached.filter((v) => v.id !== vehicleId);
      setCachedVehicles(filtered);
      
      // ✨ NUEVO: Disparar evento personalizado para notificar a otros hooks
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('vehiclesCacheUpdated'));
      }
    }
  } catch (error) {
    logger.error('Error al remover vehículo del cache', error, {
      component: 'entitiesCache',
      action: 'removeVehicleFromCache',
      vehicleId,
    });
  }
};

/**
 * Limpia el cache de vehículos
 */
export const clearVehiclesCache = (): void => {
  try {
    localStorage.removeItem(VEHICLES_CACHE_KEY);
  } catch (error) {
    logger.error('Error al limpiar cache de vehículos', error, {
      component: 'entitiesCache',
      action: 'clearVehiclesCache',
    });
  }
};

// ==================== INMUEBLES ====================

/**
 * Obtiene los inmuebles del cache si existen y no han expirado
 * @returns Array de inmuebles DTOs o null si no hay cache válido
 */
export const getCachedImmovables = (): ImmovableWithRemindersDTO[] | null => {
  try {
    const cached = localStorage.getItem(IMMOVABLES_CACHE_KEY);
    if (!cached) return null;

    const entry: CacheEntry<ImmovableWithRemindersDTO[]> = JSON.parse(cached);
    const now = Date.now();

    // Verificar si el cache ha expirado
    if (now - entry.timestamp > CACHE_EXPIRY_MS) {
      localStorage.removeItem(IMMOVABLES_CACHE_KEY);
      return null;
    }

    // Los DTOs ya contienen strings para las fechas, retornar directamente
    return entry.data;
  } catch (error) {
    // Si hay error al leer el cache, limpiarlo
    logger.error('Error al leer cache de inmuebles', error, {
      component: 'entitiesCache',
      action: 'getCachedImmovables',
    });
    localStorage.removeItem(IMMOVABLES_CACHE_KEY);
    return null;
  }
};

/**
 * Guarda los inmuebles en el cache
 * @param immovables Array de inmuebles DTOs a guardar
 */
export const setCachedImmovables = (immovables: ImmovableWithRemindersDTO[]): void => {
  try {
    const entry: CacheEntry<ImmovableWithRemindersDTO[]> = {
      data: immovables,
      timestamp: Date.now(),
    };
    localStorage.setItem(IMMOVABLES_CACHE_KEY, JSON.stringify(entry));
  } catch (error) {
    logger.error('Error al guardar inmuebles en cache', error, {
      component: 'entitiesCache',
      action: 'setCachedImmovables',
    });
  }
};

/**
 * Agrega un inmueble al cache (al crear)
 * @param immovable Inmueble DTO a agregar
 */
export const addImmovableToCache = (immovable: ImmovableWithRemindersDTO): void => {
  try {
    const cached = getCachedImmovables();
    if (cached) {
      // Verificar que no exista ya (por ID)
      const exists = cached.some((i) => i.id === immovable.id);
      if (!exists) {
        setCachedImmovables([immovable, ...cached]);
      }
    }
  } catch (error) {
    logger.error('Error al agregar inmueble al cache', error, {
      component: 'entitiesCache',
      action: 'addImmovableToCache',
      immovableId: immovable.id,
    });
  }
};

/**
 * Remueve un inmueble del cache (al eliminar)
 * @param immovableId ID del inmueble a remover
 */
export const removeImmovableFromCache = (immovableId: string): void => {
  try {
    const cached = getCachedImmovables();
    if (cached) {
      const filtered = cached.filter((i) => i.id !== immovableId);
      setCachedImmovables(filtered);
    }
  } catch (error) {
    logger.error('Error al remover inmueble del cache', error, {
      component: 'entitiesCache',
      action: 'removeImmovableFromCache',
      immovableId,
    });
  }
};

/**
 * Actualiza un inmueble en el cache (al editar)
 * @param immovable Inmueble DTO actualizado
 */
export const updateImmovableInCache = (immovable: ImmovableWithRemindersDTO): void => {
  try {
    const cached = getCachedImmovables();
    if (cached) {
      const updated = cached.map((i) => (i.id === immovable.id ? immovable : i));
      setCachedImmovables(updated);
    }
  } catch (error) {
    logger.error('Error al actualizar inmueble en cache', error, {
      component: 'entitiesCache',
      action: 'updateImmovableInCache',
      immovableId: immovable.id,
    });
  }
};

/**
 * Limpia el cache de inmuebles
 */
export const clearImmovablesCache = (): void => {
  try {
    localStorage.removeItem(IMMOVABLES_CACHE_KEY);
  } catch (error) {
    logger.error('Error al limpiar cache de inmuebles', error, {
      component: 'entitiesCache',
      action: 'clearImmovablesCache',
    });
  }
};

// ==================== PAYMENT CALENDAR ====================

/**
 * Obtiene la clave del cache para payment calendar
 * @param month - Número del mes (1-12). Si no se proporciona, usa la clave global.
 * @param year - Año. Si no se proporciona, usa el año actual.
 * @returns Clave del cache
 */
const getPaymentCalendarCacheKey = (month?: number, year?: number): string => {
  if (month !== undefined && year !== undefined) {
    return `${PAYMENT_CALENDAR_CACHE_KEY}_${year}_${month}`;
  }
  return PAYMENT_CALENDAR_CACHE_KEY;
};

/**
 * Obtiene el payment calendar del cache si existe y no ha expirado
 * @param month - Número del mes (1-12) para obtener cache específico del mes. Si no se proporciona, obtiene el cache global.
 * @param year - Año para obtener cache específico. Si no se proporciona, usa el año actual.
 * @returns PaymentCalendar o null si no hay cache válido
 */
export const getCachedPaymentCalendar = (month?: number, year?: number): PaymentCalendar | null => {
  try {
    const cacheKey = getPaymentCalendarCacheKey(month, year);
    const cached = localStorage.getItem(cacheKey);
    if (!cached) return null;

    const entry: CacheEntry<PaymentCalendar> = JSON.parse(cached);
    const now = Date.now();

    // Verificar si el cache ha expirado
    if (now - entry.timestamp > PAYMENT_CALENDAR_CACHE_EXPIRY_MS) {
      localStorage.removeItem(cacheKey);
      return null;
    }

    return entry.data;
  } catch (error) {
    // Si hay error al leer el cache, limpiarlo
    logger.error('Error al leer cache de payment calendar', error, {
      component: 'entitiesCache',
      action: 'getCachedPaymentCalendar',
      month,
      year,
    });
    const cacheKey = getPaymentCalendarCacheKey(month, year);
    localStorage.removeItem(cacheKey);
    return null;
  }
};

/**
 * Guarda el payment calendar en el cache
 * @param paymentCalendar PaymentCalendar a guardar
 * @param month - Número del mes (1-12) para guardar cache específico del mes. Si no se proporciona, guarda en cache global.
 * @param year - Año para guardar cache específico. Si no se proporciona, usa el año actual.
 */
export const setCachedPaymentCalendar = (paymentCalendar: PaymentCalendar, month?: number, year?: number): void => {
  try {
    const cacheKey = getPaymentCalendarCacheKey(month, year);
    const entry: CacheEntry<PaymentCalendar> = {
      data: paymentCalendar,
      timestamp: Date.now(),
    };
    localStorage.setItem(cacheKey, JSON.stringify(entry));
  } catch (error: unknown) {
    logger.error('Error al guardar payment calendar en cache', error, {
      component: 'entitiesCache',
      action: 'setCachedPaymentCalendar',
      month,
      year,
    });
  }
};

/**
 * Limpia el cache de payment calendar
 * @param month - Número del mes (1-12) para limpiar cache específico del mes. Si no se proporciona, limpia el cache completo
 * @param year - Año para limpiar cache específico. Si no se proporciona, limpia todos los años
 * @remarks Útil cuando se hace un pago, se agrega/edita un vehículo, o se actualiza una vigencia
 */
export const clearPaymentCalendarCache = (month?: number, year?: number): void => {
  try {
    if (month !== undefined && year !== undefined) {
      // Limpiar cache específico del mes
      const cacheKey = getPaymentCalendarCacheKey(month, year);
      localStorage.removeItem(cacheKey);
    } else {
      // Limpiar el cache completo de payment calendar
      // Primero el cache global
      localStorage.removeItem(PAYMENT_CALENDAR_CACHE_KEY);

      // Luego limpiar todos los caches por mes (últimos 24 meses para cubrir 2 años)
      const currentYear = new Date().getFullYear();
      for (let y = currentYear - 1; y <= currentYear + 1; y++) {
        for (let m = 1; m <= 12; m++) {
          const cacheKey = getPaymentCalendarCacheKey(m, y);
          localStorage.removeItem(cacheKey);
        }
      }
    }
  } catch (error: unknown) {
    logger.error('Error al limpiar cache de payment calendar', error, {
      component: 'entitiesCache',
      action: 'clearPaymentCalendarCache',
      month,
      year,
    });
  }
};

// ==================== VEHICLE INFO BY PLATE ====================

const buildVehicleInfoCacheKey = (plate: string, municipality: string): string => {
  return `${VEHICLE_INFO_BY_PLATE_CACHE_KEY}_${plate}_${municipality}`;
};

/**
 * Obtiene la información de vehículo por placa/municipio desde el cache si existe y no ha expirado
 * @param plate - Placa normalizada (mayúsculas, sin espacios)
 * @param municipality - Municipio normalizado (minúsculas, sin tildes)
 * @returns VehicleInfoByPlate o null si no hay cache válido
 */
export const getCachedVehicleInfoByPlate = (
  plate: string,
  municipality: string
): VehicleInfoByPlate | null => {
  try {
    if (typeof window === 'undefined' || typeof sessionStorage === 'undefined') {
      return null;
    }

    const cacheKey = buildVehicleInfoCacheKey(plate, municipality);
    const cached = sessionStorage.getItem(cacheKey);

    if (!cached) {
      return null;
    }

    const entry: CacheEntry<VehicleInfoByPlate> = JSON.parse(cached);
    const now = Date.now();

    if (now - entry.timestamp > CACHE_EXPIRY_MS) {
      sessionStorage.removeItem(cacheKey);
      return null;
    }

    return entry.data;
  } catch (error: unknown) {
    logger.error('Error al leer cache de información de vehículo por placa', error, {
      component: 'entitiesCache',
      action: 'getCachedVehicleInfoByPlate',
      plate,
      municipality,
    });

    try {
      const cacheKey = buildVehicleInfoCacheKey(plate, municipality);
      sessionStorage.removeItem(cacheKey);
    } catch {
      // Ignorar errores al limpiar una entrada corrupta
    }

    return null;
  }
};

/**
 * Guarda la información de vehículo por placa/municipio en el cache
 * @param info - Información completa del vehículo
 * @param plate - Placa normalizada (mayúsculas, sin espacios)
 * @param municipality - Municipio normalizado (minúsculas, sin tildes)
 */
export const setCachedVehicleInfoByPlate = (
  info: VehicleInfoByPlate,
  plate: string,
  municipality: string
): void => {
  try {
    if (typeof window === 'undefined' || typeof sessionStorage === 'undefined') {
      return;
    }

    const cacheKey = buildVehicleInfoCacheKey(plate, municipality);
    const entry: CacheEntry<VehicleInfoByPlate> = {
      data: info,
      timestamp: Date.now(),
    };

    sessionStorage.setItem(cacheKey, JSON.stringify(entry));
  } catch (error: unknown) {
    logger.error('Error al guardar información de vehículo por placa en cache', error, {
      component: 'entitiesCache',
      action: 'setCachedVehicleInfoByPlate',
      plate,
      municipality,
    });
  }
};
