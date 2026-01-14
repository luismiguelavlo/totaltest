import { MunicipalInformationData } from "@/store/cart/cartSlice";
import { logger } from "@/utils/logger";

interface ValiditiesData {
  departmentalInformation?: Array<{ validity?: string | number; total?: number; balanceToPay?: number }>;
  municipalInformation?: MunicipalInformationData[];
}

export type ValidityCacheEntry = {
  validities: ValiditiesData | null;
  deptInfo: { idParametro: number; id_client_sci: number; name: string } | null;
  plate: string | null;
  department: string | null;
  totalAmount: number;
  hasDebts: boolean;
  cachedAt: number; // Timestamp de cuando se guardó (en milisegundos)
  // Años de vigencia de las deudas municipales (ej: [2025, 2024, 2023])
  debtYears?: number[];
};

type BuildCacheKeyInput = {
  plate?: string | null;
  department?: string | null;
  title?: string | null;
};

const tokenCache = new Map<string, string>();
const validityCache = new Map<string, ValidityCacheEntry>();

// Cache para el cálculo de 11:59 PM (se recalcula cada vez que cambia el día)
let cachedElevenFiftyNine: { timestamp: number; value: number } | null = null;

// Clave para sessionStorage
const STORAGE_KEY_PREFIX = "totalapp_validity_cache_";

// Zona horaria de Colombia (America/Bogota, UTC-5)
const COLOMBIA_TIMEZONE = "America/Bogota";

// Tracking de peticiones en progreso para evitar duplicados y permitir cancelación
interface PendingRequest {
  abortController: AbortController;
  timestamp: number;
}

const pendingRequests = new Map<string, PendingRequest>();

export const buildValidityCacheKey = ({ plate, department, title }: BuildCacheKeyInput): string | null => {
  if (!plate || !department || !title) {
    return null;
  }
  return `${plate}-${department}-${title}`;
};

/**
 * Obtiene la fecha de las 11:59:59 PM del día actual en zona horaria de Colombia
 * @returns Timestamp en milisegundos de las 23:59:59 del día actual en Colombia
 */
const getColombiaElevenFiftyNine = (): number => {
  try {
    const now = Date.now();
    
    // Usar cache si está disponible y es del mismo día
    if (cachedElevenFiftyNine) {
      const cacheAge = now - cachedElevenFiftyNine.timestamp;
      // Si el cache es de hace menos de 1 hora, reutilizarlo (evita recalcular constantemente)
      if (cacheAge < 3600000) {
        return cachedElevenFiftyNine.value;
      }
    }
    
    const nowDate = new Date();
    
    // Obtener fecha actual en zona horaria de Colombia
    const formatter = new Intl.DateTimeFormat("en-US", {
      timeZone: COLOMBIA_TIMEZONE,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
    
    const parts = formatter.formatToParts(nowDate);
    const year = parseInt(parts.find(p => p.type === "year")?.value ?? "0", 10);
    const month = parseInt(parts.find(p => p.type === "month")?.value ?? "0", 10);
    const day = parseInt(parts.find(p => p.type === "day")?.value ?? "0", 10);
    
    // Crear fecha de las 23:59:59 en Colombia del día actual
    // Colombia está en UTC-5, entonces:
    // 23:59:59 del día actual en Colombia = 04:59:59 UTC del día siguiente
    // Date.UTC maneja automáticamente el desbordamiento de días (ej: día 32 pasa al siguiente mes)
    const elevenFiftyNineColombia = Date.UTC(year, month - 1, day + 1, 4, 59, 59, 999);
    
    // Guardar en cache
    cachedElevenFiftyNine = {
      timestamp: now,
      value: elevenFiftyNineColombia,
    };
    
    return elevenFiftyNineColombia;
  } catch (error: unknown) {
    logger.error('Error al calcular 11:59 PM de Colombia', error, {
      component: 'validityCache',
      action: 'getColombiaElevenFiftyNine',
    });
    const now = new Date();
    const elevenFiftyNine = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
    return elevenFiftyNine.getTime();
  }
};

/**
 * Verifica si el cache ha expirado (si pasó las 11:59:59 PM en Colombia)
 * @param cachedAt - Timestamp de cuando se guardó el cache
 * @returns true si el cache expiró, false si aún es válido
 */
const isCacheExpired = (cachedAt: number | undefined): boolean => {
  // Si no tiene cachedAt, considerarlo expirado (Opción A: más seguro)
  if (cachedAt === undefined || cachedAt === null) {
    return true;
  }
  
  const now = Date.now();
  const colombiaElevenFiftyNine = getColombiaElevenFiftyNine();
  
  // El cache expira si la hora actual (now) es mayor o igual a las 11:59:59 PM de Colombia
  // Es decir, si ya pasó las 11:59:59 PM del día en que se guardó el cache
  const isExpired = now >= colombiaElevenFiftyNine;
  
  return isExpired;
};

// ===== FUNCIONES AUXILIARES PARA getCachedValidity =====

/**
 * Verifica si sessionStorage está disponible
 */
const isSessionStorageAvailable = (): boolean => {
  return typeof window !== "undefined" && typeof sessionStorage !== "undefined";
};

/**
 * Obtiene la clave de storage para una clave de cache
 */
const getStorageKey = (key: string): string => {
  return `${STORAGE_KEY_PREFIX}${key}`;
};

/**
 * Intenta cargar una entrada desde sessionStorage
 */
const loadFromSessionStorage = (key: string): ValidityCacheEntry | null => {
  if (!isSessionStorageAvailable()) {
    return null;
  }

  try {
    const storageKey = getStorageKey(key);
    const stored = sessionStorage.getItem(storageKey);
    
    if (!stored) {
      return null;
    }

    const entry = JSON.parse(stored) as ValidityCacheEntry;
    validityCache.set(key, entry);
    return entry;
  } catch (parseError: unknown) {
    logger.error('Error al parsear entrada del cache de valididades desde sessionStorage', parseError, {
      component: 'validityCache',
      action: 'loadFromSessionStorage',
      key,
    });
    const storageKey = getStorageKey(key);
    try {
      sessionStorage.removeItem(storageKey);
    } catch (removeError: unknown) {
      logger.error('Error al eliminar entrada corrupta del cache de valididades', removeError, {
        component: 'validityCache',
        action: 'loadFromSessionStorage',
        key,
        storageKey,
      });
    }
    return null;
  }
};

/**
 * Limpia una entrada expirada de memoria y sessionStorage
 */
const clearExpiredEntry = (key: string): void => {
  validityCache.delete(key);
  
  if (!isSessionStorageAvailable()) {
    return;
  }

  try {
    const storageKey = getStorageKey(key);
    sessionStorage.removeItem(storageKey);
  } catch (error) {
    logger.error('Error al limpiar entrada expirada del cache de valididades', error, {
      component: 'validityCache',
      action: 'clearExpiredEntry',
      key,
    });
  }
};

/**
 * Obtiene una entrada del cache de valididades
 * - Primero busca en memoria
 * - Si no está, busca en sessionStorage
 * - Verifica expiración (lazy): si expiró, limpia y retorna null
 * - Si no tiene cachedAt, se considera expirado (más seguro)
 * 
 * @param key - Clave del cache
 * @returns Entrada del cache o null si no existe o expiró
 */
export const getCachedValidity = (key: string | null): ValidityCacheEntry | null => {
  if (!key) {
    return null;
  }
  
  let entry = validityCache.get(key) ?? null;
  
  if (!entry) {
    try {
      entry = loadFromSessionStorage(key);
    } catch {
      // sessionStorage puede fallar en modo incógnito o si está lleno
      // Continuar sin error, el cache en memoria seguirá funcionando
    }
  }
  
  if (!entry) {
    return null;
  }

  if (isCacheExpired(entry.cachedAt)) {
    clearExpiredEntry(key);
    return null;
  }

  return entry;
};

/**
 * Guarda una entrada en el cache de valididades
 * - Guarda en memoria para acceso rápido
 * - Guarda en sessionStorage para persistencia entre recargas
 * - Agrega timestamp cachedAt automáticamente
 * 
 * @param key - Clave del cache
 * @param entry - Entrada a guardar (cachedAt será sobrescrito con timestamp actual)
 */
export const setCachedValidity = (key: string, entry: ValidityCacheEntry): void => {
  // Agregar timestamp actual si no existe o sobrescribir
  const now = Date.now();
  const entryWithTimestamp: ValidityCacheEntry = {
    ...entry,
    cachedAt: now,
  };
  
  
  // Guardar en memoria
  validityCache.set(key, entryWithTimestamp);
  
  // Guardar en sessionStorage para persistencia
  try {
    if (typeof window !== "undefined" && typeof sessionStorage !== "undefined") {
      const storageKey = `${STORAGE_KEY_PREFIX}${key}`;
      sessionStorage.setItem(storageKey, JSON.stringify(entryWithTimestamp));
      
      // ✨ Disparar evento personalizado para notificar que el cache se actualizó
      // Esto permite que los componentes React se re-rendericen cuando el cache cambia
      window.dispatchEvent(new CustomEvent('validityCacheUpdated', {
        detail: { key, plate: entry.plate, department: entry.department }
      }));
    }
  } catch (error: unknown) {
    logger.error('Error al guardar entrada en cache de valididades', error, {
      component: 'validityCache',
      action: 'setCachedValidity',
      key,
    });
  }
};

/**
 * Limpia una entrada específica del cache de valididades
 */
const clearSpecificValidityEntry = (key: string): void => {
  validityCache.delete(key);
  
  try {
    if (typeof window !== "undefined" && typeof sessionStorage !== "undefined") {
      const storageKey = `${STORAGE_KEY_PREFIX}${key}`;
      sessionStorage.removeItem(storageKey);
    }
  } catch (error: unknown) {
    logger.error('Error al limpiar entrada específica del cache de valididades', error, {
      component: 'validityCache',
      action: 'clearSpecificValidityEntry',
      key,
    });
  }
};

/**
 * Limpia el cache completo de valididades desde sessionStorage
 */
const clearAllValidityFromSessionStorage = (): void => {
  if (typeof window === "undefined" || typeof sessionStorage === "undefined") {
    return;
  }

  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < sessionStorage.length; i++) {
      const storageKey = sessionStorage.key(i);
      if (storageKey?.startsWith(STORAGE_KEY_PREFIX)) {
        keysToRemove.push(storageKey);
      }
    }
    
    keysToRemove.forEach((storageKey) => {
      try {
        sessionStorage.removeItem(storageKey);
      } catch (error: unknown) {
        logger.error('Error al eliminar clave del cache de valididades', error, {
          component: 'validityCache',
          action: 'clearAllValidityFromSessionStorage',
          storageKey,
        });
      }
    });
  } catch (error: unknown) {
    logger.error('Error al limpiar el cache completo de valididades', error, {
      component: 'validityCache',
      action: 'clearAllValidityFromSessionStorage',
    });
  }
};

/**
 * Limpia el cache de valididades
 * - Si se proporciona key, limpia solo esa entrada
 * - Si no se proporciona key, limpia el cache completo
 * - Limpia tanto memoria como sessionStorage
 * 
 * @param key - Clave específica a limpiar (opcional)
 */
export const clearValidityCache = (key?: string): void => {
  if (key) {
    clearSpecificValidityEntry(key);
    return;
  }
  
  validityCache.clear();
  clearAllValidityFromSessionStorage();
};

export const clearTokenCache = (key?: string) => {
  if (key) {
    if (tokenCache.has(key)) {
      tokenCache.delete(key);
    }
    return;
  }
  if (tokenCache.size > 0) {
    tokenCache.clear();
  }
};

/**
 * Registra una petición en progreso para un vehículo específico
 * @param key - Clave de cache del vehículo
 * @param abortController - AbortController para cancelar la petición
 */
export const registerPendingRequest = (key: string, abortController: AbortController) => {
  pendingRequests.set(key, {
    abortController,
    timestamp: Date.now(),
  });
};

/**
 * Obtiene la petición en progreso para un vehículo específico
 * @param key - Clave de cache del vehículo
 * @returns AbortController si existe una petición en progreso, null en caso contrario
 */
export const getPendingRequest = (key: string | null): AbortController | null => {
  if (!key) {
    return null;
  }
  const pending = pendingRequests.get(key);
  if (!pending) {
    return null;
  }
  
  // Limpiar peticiones muy antiguas (> 30 segundos)
  const age = Date.now() - pending.timestamp;
  if (age > 30000) {
    pendingRequests.delete(key);
    return null;
  }
  
  return pending.abortController;
};

/**
 * Cancela y elimina una petición en progreso
 * @param key - Clave de cache del vehículo
 * @returns true si se canceló una petición, false si no existía
 */
export const cancelPendingRequest = (key: string | null): boolean => {
  if (!key) {
    return false;
  }
  
  const pending = pendingRequests.get(key);
  if (pending) {
    const wasAborted = pending.abortController.signal.aborted;
    
    if (!wasAborted) {
      pending.abortController.abort();
    }
    
    pendingRequests.delete(key);
    return true;
  }
  
  return false;
};

/**
 * Elimina el registro de una petición completada
 * @param key - Clave de cache del vehículo
 */
export const clearPendingRequest = (key: string | null) => {
  if (!key) {
    return;
  }
  pendingRequests.delete(key);
};


