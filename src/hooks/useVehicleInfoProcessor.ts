'use client';

import { useCallback } from 'react';
import { VehicleInfoByPlate, CreateVehicleInput } from '@/core/entities/vehicle.entity';
import { Department, Municipality } from '@/core/entities/location.entity';
import { useVehicleInfoByPlate } from './useVehicleInfoByPlate';
import { mapVehicleInfoToCreateInputs } from '@/infraestructure/mappers/vehicle-info-by-plate.mappers';
import { getMunicipalitiesAction } from '@/actions/location/get-municipalities.action';
import { findDepartmentIdByName } from '@/helpers/vehicle-location.helper';
import { logger } from '@/utils/logger';

/**
 * Props para el hook useVehicleInfoProcessor
 */
interface UseVehicleInfoProcessorProps {
  departments: Department[];
  locationResolver: {
    extractDepartmentCodes: (info: VehicleInfoByPlate) => Set<string>;
    loadMunicipalitiesByDepartment: (departmentCodes: Set<string>) => Promise<Map<number, Municipality[]>>;
    findLocationFromSelectedMunicipality: (
      municipality: string,
      municipalitiesByDepartmentId: Map<number, Municipality[]>
    ) => Promise<{ departmentId?: number; municipalityId?: number; departmentName?: string }>;
    findDepartmentFromApiIfNeeded: (
      departmentCodes: Set<string>,
      departmentName: string | undefined,
      firstVehicleFromInfo: any,
      municipality: string,
      municipalitiesByDepartmentId: Map<number, Municipality[]>
    ) => Promise<{ departmentId?: number; departmentName?: string }>;
    updateCreateInputsWithIds: (
      createInputs: CreateVehicleInput[],
      foundDepartmentId: number | undefined,
      foundMunicipalityId: number | undefined,
      municipality: string,
      municipalitiesByDepartmentId: Map<number, Municipality[]>
    ) => CreateVehicleInput[];
    setMunicipalitiesMap: React.Dispatch<React.SetStateAction<Map<number, Municipality[]>>>;
  };
  cache: {
    saveValiditiesToCache: (
      info: VehicleInfoByPlate,
      normalizedPlate: string,
      departmentIdToUse: number | undefined,
      departmentNameToUse: string | undefined
    ) => void;
  };
  onPendingDataChange?: (data: { departmentName?: string; municipalityName?: string }) => void;
}

/**
 * Resultado del procesamiento de información de vehículo
 */
export interface ProcessedVehicleInfo {
  filteredInputs: CreateVehicleInput[];
  documentSuffix: string;
}

/**
 * Retorno del hook useVehicleInfoProcessor
 */
interface UseVehicleInfoProcessorReturn {
  validateVehicleInfo: (info: any) => void;
  filterInputsByPlate: (createInputs: CreateVehicleInput[], normalizedPlate: string) => CreateVehicleInput[];
  extractDocumentSuffix: (ownerDocument: string | undefined) => string;
  processVehicleInfo: (normalizedPlate: string, municipality: string) => Promise<ProcessedVehicleInfo>;
}

/**
 * Hook para procesar información de vehículos
 *
 * Encapsula toda la lógica de procesamiento de información de vehículos incluyendo:
 * - Validación de información del vehículo
 * - Filtrado de inputs por placa
 * - Extracción de sufijo de documento
 * - Procesamiento completo de información (fetch, validación, mapeo, caché)
 *
 * @param props - Propiedades del hook
 * @returns Objeto con funciones de procesamiento
 *
 * @example
 * ```tsx
 * const processor = useVehicleInfoProcessor({
 *   departments,
 *   locationResolver,
 *   cache
 * });
 *
 * const { filteredInputs, documentSuffix } = await processor.processVehicleInfo("ABC123", "Bucaramanga");
 * ```
 */
export const useVehicleInfoProcessor = ({
  departments,
  locationResolver,
  cache,
  onPendingDataChange,
}: UseVehicleInfoProcessorProps): UseVehicleInfoProcessorReturn => {
  const { fetchVehicleInfo: fetchVehicleInfoBase } = useVehicleInfoByPlate();

  // Helper: Validar información del vehículo
  const validateVehicleInfo = useCallback((info: any): void => {
    if (!info?.owners?.length) {
      throw new Error('No se encontró información para la placa ingresada.');
    }
  }, []);

  // Helper: Filtrar inputs por placa
  const filterInputsByPlate = useCallback(
    (createInputs: CreateVehicleInput[], normalizedPlate: string): CreateVehicleInput[] => {
      const filtered = createInputs.filter((vehicle) => vehicle.plate?.toUpperCase() === normalizedPlate);

      if (!filtered.length) {
        throw new Error('No se encontró información detallada de la placa solicitada.');
      }

      return filtered;
    },
    []
  );

  // Helper: Extraer sufijo del documento
  const extractDocumentSuffix = useCallback((ownerDocument: string | undefined): string => {
    if (!ownerDocument) {
      return '***';
    }

    // Limpiar el documento (remover espacios, guiones, puntos)
    const cleaned = ownerDocument
      .toString()
      .trim()
      .replace(/[\s\-.]/g, '');

    // Si tiene al menos 3 caracteres, extraer los últimos 3
    if (cleaned.length >= 3) {
      return cleaned.slice(-3);
    }

    // Si tiene menos de 3 caracteres pero tiene contenido, usar lo que tenga
    if (cleaned.length > 0) {
      return cleaned.padStart(3, '0');
    }

    return '***';
  }, []);

  // Helper: Procesar información del vehículo (optimizado)
  const processVehicleInfo = useCallback(
    async (normalizedPlate: string, municipality: string): Promise<ProcessedVehicleInfo> => {
      const { info, ownerDocument } = await fetchVehicleInfoBase(normalizedPlate, municipality);
      validateVehicleInfo(info);

      const departmentCodes = locationResolver.extractDepartmentCodes(info);

      // PRIORIDAD 1: Cargar municipios de departamentos que vienen de la API (si hay códigos)
      let municipalitiesByDepartmentId = await locationResolver.loadMunicipalitiesByDepartment(departmentCodes);

      // Obtener departamento desde la respuesta de la API
      const firstVehicleFromInfo = info.owners[0]?.vehicles[0];
      let departmentName = firstVehicleFromInfo?.departmentName?.trim();

      // PRIORIDAD 2: Si la API devolvió un departmentName, cargar ese departamento primero
      let locationFromApi: { departmentId?: number; departmentName?: string } = {};
      if (departmentName && departmentCodes.size === 0) {
        // Si no hay códigos pero hay departmentName, buscar y cargar ese departamento
        const departmentId = findDepartmentIdByName(departmentName, departments);
        if (departmentId && !municipalitiesByDepartmentId.has(departmentId)) {
          try {
            const result = await getMunicipalitiesAction(departmentId);
            if (result.success && result.data && Array.isArray(result.data)) {
              const municipalities = result.data;
              municipalitiesByDepartmentId.set(departmentId, municipalities);
              locationResolver.setMunicipalitiesMap((prev) => new Map(prev).set(departmentId, municipalities));

              locationFromApi = {
                departmentId,
                departmentName,
              };
            }
          } catch (error) {
            logger.error('Error al cargar municipios del departamento de la API', error, {
              component: 'useVehicleInfoProcessor',
              action: 'processVehicleInfo',
              departmentName,
            });
          }
        } else if (departmentId) {
          // Ya está cargado
          locationFromApi = {
            departmentId,
            departmentName,
          };
        }
      }

      // PRIORIDAD 3: Buscar ubicación desde municipio seleccionado por el usuario
      // Esta función ahora prioriza municipios conocidos (Santander) y mapas ya cargados
      const locationFromMunicipality = await locationResolver.findLocationFromSelectedMunicipality(
        municipality,
        municipalitiesByDepartmentId
      );

      // Determinar IDs finales (priorizar municipio seleccionado, luego API)
      let foundDepartmentId = locationFromMunicipality.departmentId ?? locationFromApi.departmentId;
      let foundDepartmentName = locationFromMunicipality.departmentName ?? locationFromApi.departmentName;
      let foundMunicipalityId = locationFromMunicipality.municipalityId;

      if (foundDepartmentName) {
        departmentName = foundDepartmentName;
      } else if (locationFromApi.departmentName) {
        departmentName = locationFromApi.departmentName;
      }

      // PRIORIDAD 4: Fallback - buscar desde API si aún no se encontró (solo si es necesario)
      if (!foundDepartmentId && !foundMunicipalityId) {
        const locationFromApiFallback = await locationResolver.findDepartmentFromApiIfNeeded(
          departmentCodes,
          departmentName,
          firstVehicleFromInfo,
          municipality,
          municipalitiesByDepartmentId
        );

        if (locationFromApiFallback.departmentId && !foundDepartmentId) {
          foundDepartmentId = locationFromApiFallback.departmentId;
          foundDepartmentName = locationFromApiFallback.departmentName;
          if (foundDepartmentName) {
            departmentName = foundDepartmentName;
          }
        }
      }

      // Guardar departmentName y municipalityName para usarlos después
      if (onPendingDataChange) {
        onPendingDataChange({
          departmentName: departmentName || undefined,
          municipalityName: municipality || undefined,
        });
      }

      const createInputs = mapVehicleInfoToCreateInputs(info, departments, municipalitiesByDepartmentId);

      if (!createInputs.length) {
        throw new Error('No se encontró información para la placa ingresada.');
      }

      // Actualizar los createInputs con los IDs encontrados
      const updatedCreateInputs = locationResolver.updateCreateInputsWithIds(
        createInputs,
        foundDepartmentId,
        foundMunicipalityId,
        municipality,
        municipalitiesByDepartmentId
      );

      const filteredInputs = filterInputsByPlate(updatedCreateInputs, normalizedPlate);
      const documentSuffix = extractDocumentSuffix(ownerDocument);

      // Guardar vigencias en cache
      const firstVehicleInput = filteredInputs[0];
      const departmentIdToUse = firstVehicleInput?.departmentId ?? foundDepartmentId;
      const departmentNameToUse = foundDepartmentName ?? departmentName;

      cache.saveValiditiesToCache(info, normalizedPlate, departmentIdToUse, departmentNameToUse);

      return { filteredInputs, documentSuffix };
    },
    [
      fetchVehicleInfoBase,
      validateVehicleInfo,
      locationResolver,
      filterInputsByPlate,
      extractDocumentSuffix,
      cache,
      departments,
      onPendingDataChange,
    ]
  );

  return {
    validateVehicleInfo,
    filterInputsByPlate,
    extractDocumentSuffix,
    processVehicleInfo,
  };
};
