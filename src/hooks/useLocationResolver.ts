'use client';

import { useState, useCallback, useMemo } from 'react';
import { Department, Municipality } from '@/core/entities/location.entity';
import { getMunicipalitiesAction } from '@/actions/location/get-municipalities.action';
import { findDepartmentIdByDaneCode, findMunicipalityAndDepartmentByName } from '@/helpers/vehicle-location.helper';
import { logger } from '@/utils/logger';

/**
 * Props para el hook useLocationResolver
 */
interface UseLocationResolverProps {
  departments: Department[];
  knownVehicleMunicipalities?: Set<string>;
}

/**
 * Información de ubicación encontrada
 */
export interface LocationInfo {
  departmentId?: number;
  municipalityId?: number;
  departmentName?: string;
}

/**
 * Retorno del hook useLocationResolver
 */
interface UseLocationResolverReturn {
  municipalitiesMap: Map<number, Municipality[]>;
  setMunicipalitiesMap: React.Dispatch<React.SetStateAction<Map<number, Municipality[]>>>;
  getMunicipalityName: (
    municipalityId: number | undefined,
    municipalitiesMapLocal: Map<number, Municipality[]>
  ) => string;
  normalizeDepartmentName: (name: string) => string;
  normalizeMunicipalityName: (name: string) => string;
  extractDepartmentCodes: (info: any) => Set<string>;
  loadMunicipalitiesByDepartment: (departmentCodes: Set<string>) => Promise<Map<number, Municipality[]>>;
  findLocationFromSelectedMunicipality: (
    municipality: string,
    municipalitiesByDepartmentId: Map<number, Municipality[]>
  ) => Promise<LocationInfo>;
  findDepartmentFromApiIfNeeded: (
    departmentCodes: Set<string>,
    departmentName: string | undefined,
    firstVehicleFromInfo: any,
    municipality: string,
    municipalitiesByDepartmentId: Map<number, Municipality[]>
  ) => Promise<{ departmentId?: number; departmentName?: string }>;
  updateCreateInputsWithIds: (
    createInputs: any[],
    foundDepartmentId: number | undefined,
    foundMunicipalityId: number | undefined,
    municipality: string,
    municipalitiesByDepartmentId: Map<number, Municipality[]>
  ) => any[];
  getDepartmentByIdOrName: (
    departmentIdToUse: number | undefined,
    departmentNameToUse: string | undefined
  ) => Department | null;
}

/**
 * Hook para resolver ubicaciones (departamentos y municipios)
 *
 * Encapsula toda la lógica compleja de ubicación incluyendo:
 * - Normalización de nombres (eliminar acentos)
 * - Búsqueda de departamentos por código DANE o nombre
 * - Carga de municipios por departamento
 * - Búsqueda optimizada de municipios (prioriza Santander)
 * - Actualización de IDs en createInputs
 *
 * @param props - Propiedades del hook
 * @returns Objeto con funciones y estado para resolver ubicaciones
 *
 * @example
 * ```tsx
 * const locationResolver = useLocationResolver({
 *   departments,
 *   knownVehicleMunicipalities: KNOWN_VEHICLE_MUNICIPALITIES
 * });
 *
 * const location = await locationResolver.findLocationFromSelectedMunicipality(
 *   "Bucaramanga",
 *   municipalitiesMap
 * );
 * ```
 */
export const useLocationResolver = ({
  departments,
  knownVehicleMunicipalities,
}: UseLocationResolverProps): UseLocationResolverReturn => {
  const [municipalitiesMap, setMunicipalitiesMap] = useState<Map<number, Municipality[]>>(new Map());

  // Municipios conocidos de vehículos (todos en Santander - código DANE "68")
  const KNOWN_VEHICLE_MUNICIPALITIES = useMemo(
    () => knownVehicleMunicipalities ?? new Set(['Bucaramanga', 'Girón', 'Floridablanca', 'Barrancabermeja']),
    [knownVehicleMunicipalities]
  );

  // Helper: Verificar si un municipio es conocido (está en Santander)
  const isKnownVehicleMunicipality = useCallback(
    (municipality: string): boolean => {
      return KNOWN_VEHICLE_MUNICIPALITIES.has(municipality.trim());
    },
    [KNOWN_VEHICLE_MUNICIPALITIES]
  );

  // Helper: Obtener nombre del municipio desde su ID
  const getMunicipalityName = useCallback(
    (municipalityId: number | undefined, municipalitiesMapLocal: Map<number, Municipality[]>): string => {
      if (!municipalityId) return '';

      for (const [, municipalities] of municipalitiesMapLocal.entries()) {
        const municipality = municipalities.find((m) => m.id === municipalityId);
        if (municipality) {
          return municipality.name;
        }
      }
      return '';
    },
    []
  );

  // Helper: Normalizar nombre de departamento (eliminar acentos, convertir a minúsculas)
  const normalizeDepartmentName = useCallback((name: string): string => {
    return name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();
  }, []);

  // Helper: Normalizar nombre de municipio (eliminar acentos, convertir a minúsculas)
  const normalizeMunicipalityName = useCallback((name: string): string => {
    return name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();
  }, []);

  // Helper: Buscar departamento por nombre normalizado
  const findDepartmentByNormalizedName = useCallback(
    (departmentName: string): { code: string } | null => {
      const normalizedVehicleName = normalizeDepartmentName(departmentName);

      const department = departments.find((d) => {
        const normalizedDeptName = normalizeDepartmentName(d.name);
        return normalizedDeptName === normalizedVehicleName;
      });

      return department ? { code: department.code } : null;
    },
    [departments, normalizeDepartmentName]
  );

  // Helper: Extraer código de departamento desde departmentName de un vehículo
  const extractDepartmentCodeFromName = useCallback(
    (departmentName: string): string | null => {
      const trimmedName = departmentName.trim();

      // Verificar si departmentName es un código DANE (1-3 dígitos)
      const isDaneCode = /^\d{1,3}$/.test(trimmedName);
      if (isDaneCode) {
        return trimmedName;
      }

      // Si no es un código, es un nombre - buscar el departamento por nombre para obtener su código
      const department = findDepartmentByNormalizedName(trimmedName);
      return department ? department.code : null;
    },
    [findDepartmentByNormalizedName]
  );

  // Helper: Procesar vehículo y agregar código de departamento al set
  const processVehicleDepartmentCode = useCallback(
    (vehicle: any, departmentCodes: Set<string>): void => {
      // Priorizar departmentCode si está disponible
      if (vehicle.departmentCode?.trim()) {
        departmentCodes.add(vehicle.departmentCode.trim());
        return;
      }

      // Si no hay departmentCode, intentar extraer desde departmentName
      if (vehicle.departmentName) {
        const code = extractDepartmentCodeFromName(vehicle.departmentName);
        if (code) {
          departmentCodes.add(code);
        }
      }
    },
    [extractDepartmentCodeFromName]
  );

  // Helper: Extraer códigos de departamento únicos de los vehículos
  const extractDepartmentCodes = useCallback(
    (info: any): Set<string> => {
      const departmentCodes = new Set<string>();
      info.owners?.forEach((owner: any) => {
        owner.vehicles?.forEach((vehicle: any) => {
          processVehicleDepartmentCode(vehicle, departmentCodes);
        });
      });
      return departmentCodes;
    },
    [processVehicleDepartmentCode]
  );

  // Helper: Cargar municipios por departamento
  const loadMunicipalitiesByDepartment = useCallback(
    async (departmentCodes: Set<string>): Promise<Map<number, Municipality[]>> => {
      const municipalitiesByDepartmentId = new Map<number, Municipality[]>();

      if (departmentCodes.size === 0) {
        return municipalitiesByDepartmentId;
      }

      const departmentPromises = Array.from(departmentCodes).map(async (deptCode) => {
        const departmentId = findDepartmentIdByDaneCode(deptCode, departments);

        if (!departmentId) {
          return;
        }

        try {
          const result = await getMunicipalitiesAction(departmentId);
          if (result.success && result.data && Array.isArray(result.data)) {
            const municipalities = result.data;
            municipalitiesByDepartmentId.set(departmentId, municipalities);
            setMunicipalitiesMap((prev) => new Map(prev).set(departmentId, municipalities));
          }
        } catch (error) {
          // Continuar con otros departamentos aunque falle uno
          logger.error('Error al cargar municipios para departamento', error, {
            component: 'useLocationResolver',
            action: 'loadMunicipalitiesByDepartment',
            departmentId,
          });
        }
      });

      await Promise.all(departmentPromises);

      return municipalitiesByDepartmentId;
    },
    [departments]
  );

  // Helper: Buscar municipio por nombre en todos los departamentos
  const findAndLoadMunicipalityByName = useCallback(
    async (municipalityName: string): Promise<Map<number, Municipality[]>> => {
      const municipalitiesByDepartmentId = new Map<number, Municipality[]>();
      const normalizedName = normalizeMunicipalityName(municipalityName);

      // Cargar en paralelo con límite de concurrencia (5 a la vez) y detener cuando se encuentre
      const CONCURRENT_LIMIT = 5;

      for (let i = 0; i < departments.length; i += CONCURRENT_LIMIT) {
        const batch = departments.slice(i, i + CONCURRENT_LIMIT);

        const results = await Promise.allSettled(
          batch.map(async (department) => {
            try {
              const result = await getMunicipalitiesAction(department.id);
              if (result.success && result.data) {
                // Buscar el municipio en la lista cargada
                const municipality = result.data.find((m) => {
                  const normalizedMunicipalityName = normalizeMunicipalityName(m.name);
                  return normalizedMunicipalityName === normalizedName;
                });

                if (municipality) {
                  municipalitiesByDepartmentId.set(department.id, result.data);
                  return { found: true, departmentId: department.id, municipalityId: municipality.id };
                }
              }
            } catch {
              // Continuar con otros departamentos aunque falle uno
            }
            return { found: false };
          })
        );

        // Verificar si se encontró el municipio en este lote
        for (const result of results) {
          if (result.status === 'fulfilled' && result.value?.found) {
            // Municipio encontrado, retornar inmediatamente
            return municipalitiesByDepartmentId;
          }
        }
      }

      return municipalitiesByDepartmentId;
    },
    [departments, normalizeMunicipalityName]
  );

  // Helper: Buscar municipio en mapas ya cargados
  const findMunicipalityInLoadedMaps = useCallback(
    (
      municipality: string,
      municipalitiesByDepartmentId: Map<number, Municipality[]>
    ): { departmentId: number; municipalityId: number; departmentName: string } | null => {
      const normalizedSearchName = normalizeMunicipalityName(municipality);

      for (const [deptId, municipalities] of municipalitiesByDepartmentId.entries()) {
        const foundMunicipality = municipalities.find((m) => {
          const normalizedMunicipalityName = normalizeMunicipalityName(m.name);
          return normalizedMunicipalityName === normalizedSearchName;
        });

        if (foundMunicipality) {
          const foundDept = departments.find((d) => d.id === deptId);
          if (foundDept) {
            return {
              departmentId: deptId,
              municipalityId: foundMunicipality.id,
              departmentName: foundDept.name,
            };
          }
        }
      }

      return null;
    },
    [departments, normalizeMunicipalityName]
  );

  // Helper: Cargar departamentos y buscar municipio
  const loadDepartmentsAndFindMunicipality = useCallback(
    async (
      municipality: string,
      municipalitiesByDepartmentId: Map<number, Municipality[]>
    ): Promise<{ departmentId: number; municipalityId: number; departmentName: string } | null> => {
      const normalizedSearchName = normalizeMunicipalityName(municipality);
      const departmentsToLoad = departments.filter((dept) => !municipalitiesByDepartmentId.has(dept.id));

      if (departmentsToLoad.length === 0) {
        return null;
      }

      const CONCURRENT_LIMIT = 5;

      for (let i = 0; i < departmentsToLoad.length; i += CONCURRENT_LIMIT) {
        const batch = departmentsToLoad.slice(i, i + CONCURRENT_LIMIT);

        const results = await Promise.allSettled(
          batch.map(async (department) => {
            try {
              const result = await getMunicipalitiesAction(department.id);
              if (result.success && result.data) {
                const municipalitiesData = result.data;
                municipalitiesByDepartmentId.set(department.id, municipalitiesData);
                setMunicipalitiesMap((prev) => new Map(prev).set(department.id, municipalitiesData));

                const foundMunicipality = municipalitiesData.find((m) => {
                  const normalizedMunicipalityName = normalizeMunicipalityName(m.name);
                  return normalizedMunicipalityName === normalizedSearchName;
                });

                if (foundMunicipality) {
                  return {
                    department,
                    municipality: foundMunicipality,
                  };
                }
              }
              return null;
            } catch {
              return null;
            }
          })
        );

        for (const result of results) {
          if (result.status === 'fulfilled' && result.value) {
            const { department, municipality: foundMunicipality } = result.value;
            return {
              departmentId: department.id,
              municipalityId: foundMunicipality.id,
              departmentName: department.name,
            };
          }
        }
      }

      return null;
    },
    [departments, normalizeMunicipalityName]
  );

  // Helper: Buscar municipio conocido en Santander (optimización para casos comunes)
  const findKnownMunicipalityInSantander = useCallback(
    async (municipality: string, municipalitiesByDepartmentId: Map<number, Municipality[]>): Promise<LocationInfo> => {
      if (!isKnownVehicleMunicipality(municipality)) {
        return {};
      }

      // Buscar Santander por código DANE "68"
      const santanderDepartment = departments.find((d) => d.code === '68');
      if (!santanderDepartment) {
        return {};
      }

      // Si ya tenemos los municipios de Santander cargados, buscar directamente
      const santanderMunicipalities = municipalitiesByDepartmentId.get(santanderDepartment.id);
      if (santanderMunicipalities) {
        const normalizedSearchName = normalizeMunicipalityName(municipality);
        const foundMunicipality = santanderMunicipalities.find((m) => {
          const normalizedMunicipalityName = normalizeMunicipalityName(m.name);
          return normalizedMunicipalityName === normalizedSearchName;
        });

        if (foundMunicipality) {
          return {
            departmentId: santanderDepartment.id,
            municipalityId: foundMunicipality.id,
            departmentName: santanderDepartment.name,
          };
        }
      }

      // Si no están cargados, cargar solo Santander (1 llamada en lugar de 30+)
      try {
        const result = await getMunicipalitiesAction(santanderDepartment.id);
        if (result.success && result.data && Array.isArray(result.data)) {
          const municipalities = result.data;
          municipalitiesByDepartmentId.set(santanderDepartment.id, municipalities);
          setMunicipalitiesMap((prev) => new Map(prev).set(santanderDepartment.id, municipalities));

          const normalizedSearchName = normalizeMunicipalityName(municipality);
          const foundMunicipality = municipalities.find((m) => {
            const normalizedMunicipalityName = normalizeMunicipalityName(m.name);
            return normalizedMunicipalityName === normalizedSearchName;
          });

          if (foundMunicipality) {
            return {
              departmentId: santanderDepartment.id,
              municipalityId: foundMunicipality.id,
              departmentName: santanderDepartment.name,
            };
          }
        }
      } catch (error) {
        logger.error('Error al cargar municipios de Santander', error, {
          component: 'useLocationResolver',
          action: 'findKnownMunicipalityInSantander',
        });
      }

      return {};
    },
    [departments, isKnownVehicleMunicipality, normalizeMunicipalityName]
  );

  // Helper: Buscar ubicación desde municipio seleccionado por el usuario (optimizado)
  const findLocationFromSelectedMunicipality = useCallback(
    async (municipality: string, municipalitiesByDepartmentId: Map<number, Municipality[]>): Promise<LocationInfo> => {
      if (!municipality) {
        return {};
      }

      // PRIORIDAD 1: Si es un municipio conocido, buscar directamente en Santander (1 llamada)
      const knownLocation = await findKnownMunicipalityInSantander(municipality, municipalitiesByDepartmentId);
      if (knownLocation.departmentId && knownLocation.municipalityId) {
        return knownLocation;
      }

      // PRIORIDAD 2: Buscar en mapas ya cargados (0 llamadas)
      const locationInfo = findMunicipalityAndDepartmentByName(municipality, departments, municipalitiesByDepartmentId);

      if (locationInfo) {
        const foundDepartment = departments.find((d) => d.id === locationInfo.departmentId);
        if (foundDepartment) {
          return {
            departmentId: locationInfo.departmentId,
            municipalityId: locationInfo.municipalityId,
            departmentName: foundDepartment.name,
          };
        }
      }

      // PRIORIDAD 3: Buscar en mapas ya cargados (0 llamadas)
      const foundInLoaded = findMunicipalityInLoadedMaps(municipality, municipalitiesByDepartmentId);
      if (foundInLoaded) {
        return {
          departmentId: foundInLoaded.departmentId,
          municipalityId: foundInLoaded.municipalityId,
          departmentName: foundInLoaded.departmentName,
        };
      }

      // PRIORIDAD 4: Fallback - cargar departamentos y buscar (solo si es necesario)
      const foundInLoadedDepartments = await loadDepartmentsAndFindMunicipality(
        municipality,
        municipalitiesByDepartmentId
      );

      if (foundInLoadedDepartments) {
        return {
          departmentId: foundInLoadedDepartments.departmentId,
          municipalityId: foundInLoadedDepartments.municipalityId,
          departmentName: foundInLoadedDepartments.departmentName,
        };
      }

      return {};
    },
    [
      departments,
      findMunicipalityAndDepartmentByName,
      findMunicipalityInLoadedMaps,
      loadDepartmentsAndFindMunicipality,
      findKnownMunicipalityInSantander,
    ]
  );

  // Helper: Buscar departamento desde API si no se encontró
  const findDepartmentFromApiIfNeeded = useCallback(
    async (
      departmentCodes: Set<string>,
      departmentName: string | undefined,
      firstVehicleFromInfo: any,
      municipality: string,
      municipalitiesByDepartmentId: Map<number, Municipality[]>
    ): Promise<{ departmentId?: number; departmentName?: string }> => {
      if (departmentCodes.size > 0 || departmentName) {
        return {};
      }

      const municipalityName = firstVehicleFromInfo?.municipalityName ?? municipality;
      if (!municipalityName) {
        return {};
      }

      const foundMunicipalities = await findAndLoadMunicipalityByName(municipalityName);

      let foundDepartmentId: number | undefined;
      let foundDepartmentName: string | undefined;

      foundMunicipalities.forEach((municipalities, departmentId) => {
        municipalitiesByDepartmentId.set(departmentId, municipalities);
        setMunicipalitiesMap((prev) => new Map(prev).set(departmentId, municipalities));

        if (!foundDepartmentId) {
          foundDepartmentId = departmentId;
          const foundDept = departments.find((d) => d.id === departmentId);
          foundDepartmentName = foundDept?.name;
        }
      });

      return {
        departmentId: foundDepartmentId,
        departmentName: foundDepartmentName,
      };
    },
    [departments, findAndLoadMunicipalityByName]
  );

  // Helper: Actualizar IDs en createInputs
  const updateCreateInputsWithIds = useCallback(
    (
      createInputs: any[],
      foundDepartmentId: number | undefined,
      foundMunicipalityId: number | undefined,
      municipality: string,
      municipalitiesByDepartmentId: Map<number, Municipality[]>
    ): any[] => {
      // Si encontramos departmentId pero no municipalityId, buscarlo desde el municipio seleccionado
      let finalMunicipalityId = foundMunicipalityId;

      if (foundDepartmentId && !foundMunicipalityId && municipality) {
        const municipalities = municipalitiesByDepartmentId.get(foundDepartmentId) ?? [];
        const normalizedSearchName = normalizeMunicipalityName(municipality);

        const foundMunicipality = municipalities.find((m) => {
          const normalizedMunicipalityName = normalizeMunicipalityName(m.name);
          return normalizedMunicipalityName === normalizedSearchName;
        });

        finalMunicipalityId = foundMunicipality?.id;
      }

      return createInputs.map((input) => ({
        ...input,
        departmentId: foundDepartmentId ?? input.departmentId,
        municipalityId: finalMunicipalityId ?? input.municipalityId,
      }));
    },
    [normalizeMunicipalityName]
  );

  // Helper: Obtener departamento por ID o nombre
  const getDepartmentByIdOrName = useCallback(
    (departmentIdToUse: number | undefined, departmentNameToUse: string | undefined): Department | null => {
      if (departmentIdToUse) {
        return departments.find((d) => d.id === departmentIdToUse) ?? null;
      }

      if (departmentNameToUse) {
        return departments.find((d) => d.name === departmentNameToUse) ?? null;
      }

      return null;
    },
    [departments]
  );

  return {
    municipalitiesMap,
    setMunicipalitiesMap,
    getMunicipalityName,
    normalizeDepartmentName,
    normalizeMunicipalityName,
    extractDepartmentCodes,
    loadMunicipalitiesByDepartment,
    findLocationFromSelectedMunicipality,
    findDepartmentFromApiIfNeeded,
    updateCreateInputsWithIds,
    getDepartmentByIdOrName,
  };
};
