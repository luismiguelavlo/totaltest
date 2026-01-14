"use client";

import { useCallback } from "react";
import { VehicleInfoByPlate, MunicipalValidityInfo } from "@/core/entities/vehicle.entity";
import { Department } from "@/core/entities/location.entity";
import { buildValidityCacheKey, setCachedValidity } from "@/utils/validityCache";
import {
  createMunicipalValidityCacheEntry,
  createPazYSalvoCacheEntry,
  createDebtYearsCacheEntry,
} from "@/helpers/municipal-validity-cache.helper";

/**
 * Props para el hook useEntityCache
 */
interface UseEntityCacheProps {
  getDepartmentByIdOrName: (
    departmentIdToUse: number | undefined,
    departmentNameToUse: string | undefined
  ) => Department | null;
}

/**
 * Retorno del hook useEntityCache
 */
interface UseEntityCacheReturn {
  saveMunicipalValiditiesToCache: (
    municipalValidities: MunicipalValidityInfo[],
    plate: string,
    departmentName: string,
    debtYears?: number[]
  ) => void;
  saveDebtYearsCache: (info: VehicleInfoByPlate, normalizedPlate: string, departmentName: string) => void;
  savePazYSalvoCache: (normalizedPlate: string, departmentName: string) => void;
  saveValiditiesToCache: (
    info: VehicleInfoByPlate,
    normalizedPlate: string,
    departmentIdToUse: number | undefined,
    departmentNameToUse: string | undefined
  ) => void;
}

/**
 * Hook para manejar el caché de vigencias de vehículos
 * 
 * Encapsula toda la lógica de guardado en caché incluyendo:
 * - Guardado de vigencias municipales
 * - Guardado de años de deuda
 * - Guardado de paz y salvo
 * - Lógica unificada de guardado según el tipo de información
 * 
 * @param props - Propiedades del hook
 * @returns Objeto con funciones para guardar en caché
 * 
 * @example
 * ```tsx
 * const cache = useEntityCache({
 *   getDepartmentByIdOrName: locationResolver.getDepartmentByIdOrName
 * });
 * 
 * cache.saveValiditiesToCache(vehicleInfo, "ABC123", departmentId, departmentName);
 * ```
 */
export const useEntityCache = ({ getDepartmentByIdOrName }: UseEntityCacheProps): UseEntityCacheReturn => {
  // Helper: Guardar cache entry con validación
  const saveCacheEntry = useCallback(
    (cacheEntry: any, normalizedPlate: string, departmentName: string): void => {
      if (!cacheEntry) {
        return;
      }

      const cacheKey = buildValidityCacheKey({
        plate: normalizedPlate,
        department: departmentName,
        title: "Tran. Municipal",
      });

      if (cacheKey) {
        setCachedValidity(cacheKey, cacheEntry);
      }
    },
    []
  );

  // Helper: Guardar vigencias municipales en cache
  const saveMunicipalValiditiesToCache = useCallback(
    (
      municipalValidities: MunicipalValidityInfo[],
      plate: string,
      departmentName: string,
      debtYears?: number[]
    ): void => {
      const cacheEntry = createMunicipalValidityCacheEntry(municipalValidities, plate, departmentName, debtYears);

      if (!cacheEntry) {
        return;
      }

      saveCacheEntry(cacheEntry, plate, departmentName);
    },
    [saveCacheEntry]
  );

  // Helper: Guardar vigencias municipales en cache (wrapper para VehicleInfoByPlate)
  const saveMunicipalValiditiesCache = useCallback(
    (info: VehicleInfoByPlate, normalizedPlate: string, departmentName: string): void => {
      saveMunicipalValiditiesToCache(info.municipalValidities!, normalizedPlate, departmentName, info.debtYears);
    },
    [saveMunicipalValiditiesToCache]
  );

  // Helper: Guardar deudas en cache
  const saveDebtYearsCache = useCallback(
    (info: VehicleInfoByPlate, normalizedPlate: string, departmentName: string): void => {
      const cacheEntry = createDebtYearsCacheEntry(
        normalizedPlate,
        departmentName,
        info.debtYears!,
        info.totalDebtsAmount ?? 0
      );
      saveCacheEntry(cacheEntry, normalizedPlate, departmentName);
    },
    [saveCacheEntry]
  );

  // Helper: Guardar paz y salvo en cache
  const savePazYSalvoCache = useCallback(
    (normalizedPlate: string, departmentName: string): void => {
      const cacheEntry = createPazYSalvoCacheEntry(normalizedPlate, departmentName);
      saveCacheEntry(cacheEntry, normalizedPlate, departmentName);
    },
    [saveCacheEntry]
  );

  // Helper: Guardar vigencias en cache
  const saveValiditiesToCache = useCallback(
    (
      info: VehicleInfoByPlate,
      normalizedPlate: string,
      departmentIdToUse: number | undefined,
      departmentNameToUse: string | undefined
    ): void => {
      if ((departmentIdToUse ?? departmentNameToUse) == null) {
        return;
      }

      const department = getDepartmentByIdOrName(departmentIdToUse, departmentNameToUse);
      if (!department) {
        return;
      }

      // Caso 1: Hay vigencias municipales (detalle del propietario)
      if (info.municipalValidities && info.municipalValidities.length > 0) {
        saveMunicipalValiditiesCache(info, normalizedPlate, department.name);
        return;
      }

      // Caso 2: Hay deudas pero no vigencias municipales (solo array deudas)
      if (info.debtYears && info.debtYears.length > 0 && info.hasPendingDebts) {
        saveDebtYearsCache(info, normalizedPlate, department.name);
        return;
      }

      // Caso 3: No hay deudas pendientes (Paz y Salvo)
      if (info.hasPendingDebts === false) {
        savePazYSalvoCache(normalizedPlate, department.name);
      }
    },
    [getDepartmentByIdOrName, saveMunicipalValiditiesCache, saveDebtYearsCache, savePazYSalvoCache]
  );

  return {
    saveMunicipalValiditiesToCache,
    saveDebtYearsCache,
    savePazYSalvoCache,
    saveValiditiesToCache,
  };
};

