/**
 * Hook para manejo seguro de sessionStorage/localStorage
 * 
 * Usa useSyncExternalStore (React 18+) para sincronización automática
 * con cambios externos y manejo seguro de errores (modo privado, storage deshabilitado)
 * 
 * @module Hooks
 */

import { useSyncExternalStore, useCallback } from 'react';

type StorageType = 'sessionStorage' | 'localStorage';

/**
 * Verifica si un tipo de storage está disponible
 * 
 * @param storage - Tipo de storage a verificar
 * @returns true si el storage está disponible, false en caso contrario
 */
const isStorageAvailable = (storage: StorageType): boolean => {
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
 * Obtiene el objeto de storage correspondiente
 * 
 * @param storage - Tipo de storage
 * @returns Objeto Storage o null si no está disponible
 */
const getStorage = (storage: StorageType): Storage | null => {
  if (typeof window === 'undefined') {
    return null;
  }

  if (!isStorageAvailable(storage)) {
    return null;
  }

  return storage === 'sessionStorage' ? window.sessionStorage : window.localStorage;
};

/**
 * Hook para leer y escribir en sessionStorage/localStorage de forma segura
 * 
 * Sincroniza automáticamente con cambios externos (pestañas, ventanas)
 * y maneja errores de storage no disponible (modo privado, storage deshabilitado)
 * 
 * @param key - Clave del storage
 * @param storage - Tipo de storage ('sessionStorage' por defecto)
 * @returns Tupla [value, setValue, removeValue, isAvailable]
 * 
 * @example
 * ```typescript
 * const [value, setValue, removeValue, isAvailable] = useStorage('my-key', 'sessionStorage');
 * 
 * // Usar valor
 * console.log(value); // string | null
 * 
 * // Guardar valor
 * setValue('new value');
 * 
 * // Eliminar valor
 * removeValue();
 * 
 * // Verificar disponibilidad
 * if (!isAvailable) {
 *   // Usar fallback en memoria
 * }
 * ```
 */
export const useStorage = (
  key: string,
  storage: StorageType = 'sessionStorage'
): [string | null, (value: string) => boolean, () => boolean, boolean] => {
  const storageObj = getStorage(storage);
  const isAvailable = storageObj !== null;

  // Función para suscribirse a cambios externos (otras pestañas, ventanas)
  const subscribe = useCallback(
    (callback: () => void) => {
      if (!isAvailable) {
        return () => {}; // No-op si storage no está disponible
      }

      // Escuchar eventos de storage (cambios en otras pestañas)
      window.addEventListener('storage', callback);
      
      // También escuchar cambios en la misma pestaña (custom event)
      const handleStorageChange = () => callback();
      window.addEventListener('storage-change', handleStorageChange);

      return () => {
        window.removeEventListener('storage', callback);
        window.removeEventListener('storage-change', handleStorageChange);
      };
    },
    [isAvailable]
  );

  // Función para obtener el valor actual
  const getSnapshot = useCallback((): string | null => {
    if (!storageObj) {
      return null;
    }

    try {
      return storageObj.getItem(key);
    } catch {
      return null;
    }
  }, [storageObj, key]);

  // Función para obtener valor en servidor (siempre null)
  const getServerSnapshot = useCallback((): string | null => {
    return null;
  }, []);

  // Usar useSyncExternalStore para sincronización automática
  const value = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  // Función para establecer valor
  const setValue = useCallback(
    (newValue: string): boolean => {
      if (!storageObj) {
        return false;
      }

      try {
        storageObj.setItem(key, newValue);
        // Disparar evento personalizado para notificar cambios en la misma pestaña
        window.dispatchEvent(new Event('storage-change'));
        return true;
      } catch (e) {
        // QuotaExceededError, SecurityError, etc.
        console.warn(`Error al guardar en ${storage}:`, e);
        return false;
      }
    },
    [storageObj, key, storage]
  );

  // Función para eliminar valor
  const removeValue = useCallback((): boolean => {
    if (!storageObj) {
      return false;
    }

    try {
      storageObj.removeItem(key);
      // Disparar evento personalizado para notificar cambios en la misma pestaña
      window.dispatchEvent(new Event('storage-change'));
      return true;
    } catch (e) {
      console.warn(`Error al eliminar de ${storage}:`, e);
      return false;
    }
  }, [storageObj, key, storage]);

  return [value, setValue, removeValue, isAvailable];
};

