/**
 * Utilidades para manejo seguro de sessionStorage/localStorage
 * 
 * Funciones helper que pueden usarse fuera de componentes React
 * (en funciones puras, helpers, etc.)
 * 
 * @module Utils
 */

type StorageType = 'sessionStorage' | 'localStorage';

/**
 * Verifica si un tipo de storage está disponible
 * 
 * @param storage - Tipo de storage a verificar
 * @returns true si el storage está disponible, false en caso contrario
 */
export const isStorageAvailable = (storage: StorageType = 'sessionStorage'): boolean => {
  if (typeof window === 'undefined') {
    return false;
  }

  try {
    const storageObj = storage === 'sessionStorage' ? window.sessionStorage : window.localStorage;
    const test = '__storage_test__';
    storageObj.setItem(test, test);
    storageObj.removeItem(test);
    return true;
  } catch (e) {
    // Safari en modo privado lanza QuotaExceededError
    // Otros navegadores pueden lanzar SecurityError
    return false;
  }
};

/**
 * Obtiene un valor del storage de forma segura
 * 
 * @param key - Clave del storage
 * @param storage - Tipo de storage ('sessionStorage' por defecto)
 * @returns Valor del storage o null si no está disponible o hay error
 */
export const safeStorageGet = (key: string, storage: StorageType = 'sessionStorage'): string | null => {
  if (!isStorageAvailable(storage)) {
    return null;
  }

  try {
    const storageObj = storage === 'sessionStorage' ? window.sessionStorage : window.localStorage;
    return storageObj.getItem(key);
  } catch {
    return null;
  }
};

/**
 * Establece un valor en el storage de forma segura
 * 
 * @param key - Clave del storage
 * @param value - Valor a guardar
 * @param storage - Tipo de storage ('sessionStorage' por defecto)
 * @returns true si se guardó correctamente, false en caso contrario
 */
export const safeStorageSet = (key: string, value: string, storage: StorageType = 'sessionStorage'): boolean => {
  if (!isStorageAvailable(storage)) {
    return false;
  }

  try {
    const storageObj = storage === 'sessionStorage' ? window.sessionStorage : window.localStorage;
    storageObj.setItem(key, value);
    return true;
  } catch (e) {
    // QuotaExceededError, SecurityError, etc.
    console.warn(`Error al guardar en ${storage}:`, e);
    return false;
  }
};

/**
 * Elimina un valor del storage de forma segura
 * 
 * @param key - Clave del storage
 * @param storage - Tipo de storage ('sessionStorage' por defecto)
 * @returns true si se eliminó correctamente, false en caso contrario
 */
export const safeStorageRemove = (key: string, storage: StorageType = 'sessionStorage'): boolean => {
  if (!isStorageAvailable(storage)) {
    return false;
  }

  try {
    const storageObj = storage === 'sessionStorage' ? window.sessionStorage : window.localStorage;
    storageObj.removeItem(key);
    return true;
  } catch (e) {
    console.warn(`Error al eliminar de ${storage}:`, e);
    return false;
  }
};

