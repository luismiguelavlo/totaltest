/**
 * Cache para pagos del usuario
 * Utiliza memoria + sessionStorage para evitar llamadas HTTP duplicadas
 */

import { UserPayments } from "@/core/entities/payment.entity";
import { GetUserPaymentsInput } from "@/core/use-cases/payments/get-user-payments.use-case";
import { logger } from "@/utils/logger";

const STORAGE_KEY_PREFIX = "totalapp_payments_cache_";
const CACHE_EXPIRY_MS = 5 * 60 * 1000; // 5 minutos

interface PaymentsCacheEntry {
  data: UserPayments;
  inputKey: string;
  cachedAt: number;
}

// Cache en memoria para acceso rápido
const paymentsCache = new Map<string, PaymentsCacheEntry>();

/**
 * Crea una clave única para el input de búsqueda
 */
const createInputKey = (input?: GetUserPaymentsInput): string => {
  if (!input) return 'default';
  return JSON.stringify(input);
};

/**
 * Verifica si el cache ha expirado
 */
const isCacheExpired = (cachedAt: number): boolean => {
  return Date.now() - cachedAt > CACHE_EXPIRY_MS;
};

/**
 * Obtiene la clave de storage para un inputKey
 */
const getStorageKey = (inputKey: string): string => {
  return `${STORAGE_KEY_PREFIX}${inputKey}`;
};

/**
 * Verifica si sessionStorage está disponible
 */
const isSessionStorageAvailable = (): boolean => {
  return typeof window !== "undefined" && typeof sessionStorage !== "undefined";
};

/**
 * Busca una entrada en sessionStorage y la carga en memoria
 */
const loadFromSessionStorage = (inputKey: string): PaymentsCacheEntry | null => {
  if (!isSessionStorageAvailable()) {
    return null;
  }

  try {
    const storageKey = getStorageKey(inputKey);
    const stored = sessionStorage.getItem(storageKey);
    
    if (!stored) {
      return null;
    }

    try {
      const entry = JSON.parse(stored) as PaymentsCacheEntry;
      // Cargar en memoria para próximas lecturas
      paymentsCache.set(inputKey, entry);
      return entry;
    } catch (parseError) {
      // Si el JSON está corrupto, limpiar y retornar null
      logger.error("Error al parsear entrada del cache de pagos desde sessionStorage", parseError, {
        inputKey,
        storageKey,
      });
      sessionStorage.removeItem(storageKey);
      return null;
    }
  } catch (storageError) {
    // sessionStorage puede fallar en modo incógnito o si está lleno
    // Continuar sin error, el cache en memoria seguirá funcionando
    logger.error("Error al acceder a sessionStorage para cache de pagos", storageError, {
      inputKey,
    });
    return null;
  }
};

/**
 * Limpia una entrada del cache (memoria y sessionStorage)
 */
const clearCacheEntry = (inputKey: string): void => {
  // Limpiar de memoria
  paymentsCache.delete(inputKey);
  
  // Limpiar de sessionStorage
  if (!isSessionStorageAvailable()) {
    return;
  }

  try {
    const storageKey = getStorageKey(inputKey);
    sessionStorage.removeItem(storageKey);
  } catch (error) {
    logger.error("Error al limpiar entrada del cache de pagos en sessionStorage", error, {
      inputKey,
    });
  }
};

/**
 * Obtiene los pagos del cache
 * - Primero busca en memoria
 * - Si no está, busca en sessionStorage
 * - Verifica expiración
 */
export const getCachedPayments = (input?: GetUserPaymentsInput): UserPayments | null => {
  const inputKey = createInputKey(input);
  
  // 1. Buscar en memoria
  let entry = paymentsCache.get(inputKey) ?? null;
  
  // 2. Si no está en memoria, buscar en sessionStorage
  entry ??= loadFromSessionStorage(inputKey);
  
  // 3. Si no hay entrada, retornar null
  if (!entry) {
    return null;
  }
  
  // 4. Verificar expiración
  if (isCacheExpired(entry.cachedAt)) {
    clearCacheEntry(inputKey);
    return null;
  }
  
  return entry.data;
};

/**
 * Guarda los pagos en el cache
 * - Guarda en memoria para acceso rápido
 * - Guarda en sessionStorage para persistencia
 */
export const setCachedPayments = (input: GetUserPaymentsInput | undefined, data: UserPayments): void => {
  const inputKey = createInputKey(input);
  
  const entry: PaymentsCacheEntry = {
    data,
    inputKey,
    cachedAt: Date.now(),
  };
  
  // Guardar en memoria
  paymentsCache.set(inputKey, entry);
  
  // Guardar en sessionStorage para persistencia
  try {
    if (typeof window !== "undefined" && typeof sessionStorage !== "undefined") {
      const storageKey = `${STORAGE_KEY_PREFIX}${inputKey}`;
      sessionStorage.setItem(storageKey, JSON.stringify(entry));
    }
  } catch (error) {
    // sessionStorage puede fallar en modo incógnito o si está lleno
    // Continuar sin error, el cache en memoria seguirá funcionando
    logger.error("Error al guardar cache de pagos en sessionStorage", error, {
      inputKey,
    });
  }
};

/**
 * Limpia una entrada específica del cache de pagos
 */
const clearSpecificEntry = (inputKey: string): void => {
  paymentsCache.delete(inputKey);
  
  try {
    if (typeof window !== "undefined" && typeof sessionStorage !== "undefined") {
      const storageKey = `${STORAGE_KEY_PREFIX}${inputKey}`;
      sessionStorage.removeItem(storageKey);
    }
  } catch (error) {
    logger.error("Error al limpiar entrada específica del cache de pagos en sessionStorage", error, {
      inputKey,
    });
  }
};

const clearAllFromSessionStorage = (): void => {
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
      } catch (error) {
        logger.error("Error al limpiar clave del cache de pagos en sessionStorage", error, {
          storageKey,
        });
      }
    });
  } catch (error) {
    logger.error("Error al limpiar cache completo de pagos en sessionStorage", error);
  }
};

export const clearPaymentsCache = (input?: GetUserPaymentsInput): void => {
  if (input !== undefined) {
    const inputKey = createInputKey(input);
    clearSpecificEntry(inputKey);
    return;
  }
  
  paymentsCache.clear();
  clearAllFromSessionStorage();
};

