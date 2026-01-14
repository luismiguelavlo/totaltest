/**
 * Utilidades para persistencia de vehículos efímeros en modo invitado
 * 
 * Guarda y restaura vehículos efímeros, deudas y estados auxiliares
 * usando sessionStorage. Solo funciona en modo invitado (?mode=guest).
 * 
 * Los datos se guardan cuando el usuario navega desde vehicle-payments
 * hacia cart o payment-method, y se restauran cuando retrocede.
 * 
 * @module Utils
 */

import { safeStorageGet, safeStorageSet, safeStorageRemove } from './storage-utils';
import type { VehicleData } from '@/types/validity.types';
import type { ValidityCacheEntry } from '@/utils/validityCache';

// ============================================================================
// CONSTANTS
// ============================================================================

/**
 * Claves de sessionStorage para los diferentes datos
 */
const STORAGE_KEYS = {
  EPHEMERAL_VEHICLES: 'vehiclePayments_ephemeralVehicles',
  EPHEMERAL_DEBTS: 'vehiclePayments_ephemeralDebts',
  HIDDEN_SAVED_VEHICLES: 'vehiclePayments_hiddenSavedVehicles',
  NEWLY_CREATED_SAVED_VEHICLES: 'vehiclePayments_newlyCreatedSavedVehicles',
} as const;

// ============================================================================
// TYPES
// ============================================================================

/**
 * Datos completos a persistir para vehículos efímeros
 */
export interface EphemeralVehiclesData {
  /** Lista de vehículos efímeros agregados */
  ephemeralVehicles: VehicleData[];
  /** Mapa de deudas efímeras serializado como Array de [key, value] */
  ephemeralDebts: Array<[string, ValidityCacheEntry]>;
  /** Set de vehículos guardados ocultos localmente, serializado como Array */
  hiddenSavedVehicles: string[];
  /** Set de vehículos guardados recién creados, serializado como Array */
  newlyCreatedSavedVehicles: string[];
}

// ============================================================================
// SAVE FUNCTIONS
// ============================================================================

/**
 * Guarda todos los datos de vehículos efímeros en sessionStorage
 * 
 * SOLO debe usarse en modo invitado (?mode=guest).
 * Serializa Maps y Sets a Arrays para poder guardarlos en JSON.
 * 
 * @param data - Datos a guardar
 * @returns true si se guardó correctamente, false en caso contrario
 * 
 * @example
 * ```typescript
 * const success = saveEphemeralVehiclesData({
 *   ephemeralVehicles: [...],
 *   ephemeralDebts: Array.from(ephemeralDebts.entries()),
 *   hiddenSavedVehicles: Array.from(hiddenSavedVehicles),
 *   newlyCreatedSavedVehicles: Array.from(newlyCreatedSavedVehicles),
 * });
 * ```
 */
export const saveEphemeralVehiclesData = (data: EphemeralVehiclesData): boolean => {
  try {
    // Validar que los datos sean válidos
    if (!data || typeof data !== 'object') {
      console.warn('⚠️ [ephemeralVehiclesStorage] Datos inválidos para guardar');
      return false;
    }

    // Serializar vehículos efímeros
    const vehiclesJson = JSON.stringify(data.ephemeralVehicles);
    const vehiclesSaved = safeStorageSet(STORAGE_KEYS.EPHEMERAL_VEHICLES, vehiclesJson);
    
    if (!vehiclesSaved) {
      console.warn('⚠️ [ephemeralVehiclesStorage] Error al guardar vehículos efímeros');
    }

    // Serializar deudas efímeras (Map → Array)
    const debtsJson = JSON.stringify(data.ephemeralDebts);
    const debtsSaved = safeStorageSet(STORAGE_KEYS.EPHEMERAL_DEBTS, debtsJson);
    
    if (!debtsSaved) {
      console.warn('⚠️ [ephemeralVehiclesStorage] Error al guardar deudas efímeras');
    }

    // Serializar Sets (Set → Array)
    const hiddenJson = JSON.stringify(data.hiddenSavedVehicles);
    const hiddenSaved = safeStorageSet(STORAGE_KEYS.HIDDEN_SAVED_VEHICLES, hiddenJson);
    
    if (!hiddenSaved) {
      console.warn('⚠️ [ephemeralVehiclesStorage] Error al guardar vehículos ocultos');
    }

    const newlyCreatedJson = JSON.stringify(data.newlyCreatedSavedVehicles);
    const newlyCreatedSaved = safeStorageSet(STORAGE_KEYS.NEWLY_CREATED_SAVED_VEHICLES, newlyCreatedJson);
    
    if (!newlyCreatedSaved) {
      console.warn('⚠️ [ephemeralVehiclesStorage] Error al guardar vehículos recién creados');
    }

    // Retornar true solo si todos se guardaron correctamente
    return vehiclesSaved && debtsSaved && hiddenSaved && newlyCreatedSaved;
  } catch (error) {
    console.warn('⚠️ [ephemeralVehiclesStorage] Error al guardar datos:', error);
    return false;
  }
};

// ============================================================================
// LOAD FUNCTIONS
// ============================================================================

/**
 * Carga todos los datos de vehículos efímeros desde sessionStorage
 * 
 * Deserializa Arrays de vuelta a Maps y Sets.
 * Valida la estructura de los datos antes de retornarlos.
 * 
 * @returns Datos restaurados o null si no existen, están corruptos o hay error
 * 
 * @example
 * ```typescript
 * const savedData = loadEphemeralVehiclesData();
 * if (savedData) {
 *   setEphemeralVehicles(savedData.ephemeralVehicles);
 *   setEphemeralDebts(new Map(savedData.ephemeralDebts));
 *   setHiddenSavedVehicles(new Set(savedData.hiddenSavedVehicles));
 * }
 * ```
 */
export const loadEphemeralVehiclesData = (): EphemeralVehiclesData | null => {
  try {
    // Cargar vehículos efímeros
    const vehiclesJson = safeStorageGet(STORAGE_KEYS.EPHEMERAL_VEHICLES);
    if (!vehiclesJson) {
      // No hay datos guardados, esto es normal
      return null;
    }

    const ephemeralVehicles = JSON.parse(vehiclesJson) as VehicleData[];
    
    // Validar que sea un array
    if (!Array.isArray(ephemeralVehicles)) {
      console.warn('⚠️ [ephemeralVehiclesStorage] Datos de vehículos inválidos, limpiando...');
      clearEphemeralVehiclesData();
      return null;
    }

    // Validar estructura básica de cada vehículo
    const hasInvalidVehicles = ephemeralVehicles.some(
      (v) => !v || typeof v !== 'object' || !v.id || !v.plate
    );
    
    if (hasInvalidVehicles) {
      console.warn('⚠️ [ephemeralVehiclesStorage] Estructura de vehículos inválida, limpiando...');
      clearEphemeralVehiclesData();
      return null;
    }

    // Cargar deudas efímeras (Array → Map)
    const debtsJson = safeStorageGet(STORAGE_KEYS.EPHEMERAL_DEBTS);
    let ephemeralDebts: Array<[string, ValidityCacheEntry]> = [];
    
    if (debtsJson) {
      const parsed = JSON.parse(debtsJson) as Array<[string, ValidityCacheEntry]>;
      
      // Validar que sea un array
      if (Array.isArray(parsed)) {
        // Validar estructura básica de cada entrada
        const hasInvalidDebts = parsed.some(
          (entry) => !Array.isArray(entry) || entry.length !== 2 || typeof entry[0] !== 'string'
        );
        
        if (!hasInvalidDebts) {
          ephemeralDebts = parsed;
        } else {
          console.warn('⚠️ [ephemeralVehiclesStorage] Estructura de deudas inválida, usando array vacío');
        }
      }
    }

    // Cargar Sets (Array → Set)
    const hiddenJson = safeStorageGet(STORAGE_KEYS.HIDDEN_SAVED_VEHICLES);
    let hiddenSavedVehicles: string[] = [];
    
    if (hiddenJson) {
      const parsed = JSON.parse(hiddenJson) as string[];
      if (Array.isArray(parsed)) {
        // Validar que todos los elementos sean strings
        const hasInvalidItems = parsed.some((item) => typeof item !== 'string');
        if (!hasInvalidItems) {
          hiddenSavedVehicles = parsed;
        }
      }
    }

    const newlyCreatedJson = safeStorageGet(STORAGE_KEYS.NEWLY_CREATED_SAVED_VEHICLES);
    let newlyCreatedSavedVehicles: string[] = [];
    
    if (newlyCreatedJson) {
      const parsed = JSON.parse(newlyCreatedJson) as string[];
      if (Array.isArray(parsed)) {
        // Validar que todos los elementos sean strings
        const hasInvalidItems = parsed.some((item) => typeof item !== 'string');
        if (!hasInvalidItems) {
          newlyCreatedSavedVehicles = parsed;
        }
      }
    }

    return {
      ephemeralVehicles,
      ephemeralDebts,
      hiddenSavedVehicles,
      newlyCreatedSavedVehicles,
    };
  } catch (error) {
    console.warn('⚠️ [ephemeralVehiclesStorage] Error al cargar datos:', error);
    // Limpiar datos corruptos
    clearEphemeralVehiclesData();
    return null;
  }
};

// ============================================================================
// CLEAR FUNCTIONS
// ============================================================================

/**
 * Limpia todos los datos de vehículos efímeros de sessionStorage
 * 
 * Útil cuando:
 * - El usuario inicia sesión (ya no es invitado)
 * - Se completa un pago exitoso
 * - Los datos están corruptos y necesitan limpiarse
 * 
 * @example
 * ```typescript
 * // Al iniciar sesión
 * if (isAuthenticated && !isGuestMode) {
 *   clearEphemeralVehiclesData();
 * }
 * ```
 */
export const clearEphemeralVehiclesData = (): void => {
  try {
    Object.values(STORAGE_KEYS).forEach((key) => {
      safeStorageRemove(key);
    });
  } catch (error) {
    console.warn('⚠️ [ephemeralVehiclesStorage] Error al limpiar datos:', error);
  }
};

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Verifica si hay datos guardados de vehículos efímeros en sessionStorage
 * 
 * @returns true si hay datos guardados, false en caso contrario
 * 
 * @example
 * ```typescript
 * if (hasEphemeralVehiclesData()) {
 *   const data = loadEphemeralVehiclesData();
 *   // ... restaurar datos
 * }
 * ```
 */
export const hasEphemeralVehiclesData = (): boolean => {
  return safeStorageGet(STORAGE_KEYS.EPHEMERAL_VEHICLES) !== null;
};

