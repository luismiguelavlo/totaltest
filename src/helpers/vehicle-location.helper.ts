import { Department, Municipality } from '@/core/entities/location.entity';
import { VehicleByDocument } from '@/core/entities/vehicle.entity';

/**
 * Busca el ID real de un departamento usando su código DANE
 *
 * @param departmentCode - Código DANE del departamento (ej: "68")
 * @param departments - Lista de departamentos cargados
 * @returns ID del departamento o undefined si no se encuentra
 */
export const findDepartmentIdByDaneCode = (departmentCode: string, departments: Department[]): number | undefined => {
  const department = departments.find((d) => d.code === departmentCode);
  return department?.id;
};

/**
 * Busca el ID real de un municipio usando su código DANE completo
 *
 * @param departmentCode - Código DANE del departamento (ej: "68")
 * @param municipalityCode - Código DANE del municipio (ej: "001")
 * @param municipalities - Lista de municipios del departamento correspondiente
 * @returns ID del municipio o undefined si no se encuentra
 */
const findMunicipalityIdByDaneCodes = (
  departmentCode: string,
  municipalityCode: string,
  municipalities: Municipality[]
): number | undefined => {
  // Construir código DANE completo del municipio (ej: "68001")
  const fullMunicipalityCode = `${departmentCode}${municipalityCode.padStart(3, '0')}`;

  // Buscar municipio por código DANE completo
  const municipality = municipalities.find((m) => m.code === fullMunicipalityCode);
  return municipality?.id;
};

/**
 * Busca los IDs reales de departamento y municipio usando códigos DANE
 *
 * @param vehicleByDoc - Vehículo con códigos DANE
 * @param departments - Lista de departamentos cargados
 * @param municipalities - Lista de municipios del departamento correspondiente
 * @returns Objeto con departmentId y municipalityId encontrados, o undefined si no se encuentran
 */
export const findLocationIdsByDaneCodes = (
  vehicleByDoc: VehicleByDocument,
  departments: Department[],
  municipalities: Municipality[]
): { departmentId?: number; municipalityId?: number } => {
  // Buscar ID del departamento
  const departmentId = findDepartmentIdByDaneCode(vehicleByDoc.departmentCode, departments);

  // Si no se encuentra el departamento, retornar sin municipio
  if (!departmentId) {
    return {};
  }

  // Buscar ID del municipio
  const municipalityId = findMunicipalityIdByDaneCodes(
    vehicleByDoc.departmentCode,
    vehicleByDoc.municipalityCode,
    municipalities
  );

  return { departmentId, municipalityId };
};

/**
 * Obtiene los códigos DANE únicos de departamentos de una lista de vehículos
 *
 * @param vehicles - Lista de vehículos
 * @returns Set con los códigos DANE únicos de departamentos
 */
export const getUniqueDepartmentCodes = (vehicles: VehicleByDocument[]): Set<string> => {
  const codes = new Set<string>();
  vehicles.forEach((vehicle) => {
    if (vehicle.departmentCode) {
      codes.add(vehicle.departmentCode);
    }
  });
  return codes;
};

/**
 * Busca el ID real de un departamento usando su nombre
 * Hace búsqueda case-insensitive y normaliza el nombre
 *
 * @param departmentName - Nombre del departamento (ej: "Santander", "Bucaramanga")
 * @param departments - Lista de departamentos cargados
 * @returns ID del departamento o undefined si no se encuentra
 */
export const findDepartmentIdByName = (
  departmentName: string | undefined,
  departments: Department[]
): number | undefined => {
  if (!departmentName) {
    return undefined;
  }

  // Normalizar nombre: quitar tildes, convertir a minúsculas, trim
  const normalizedName = departmentName
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();

  const department = departments.find((d) => {
    const normalizedDepartmentName = d.name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();
    return normalizedDepartmentName === normalizedName;
  });

  return department?.id;
};

/**
 * Busca el ID real de un municipio usando su nombre
 * Hace búsqueda case-insensitive y normaliza el nombre
 *
 * @param municipalityName - Nombre del municipio (ej: "Bucaramanga")
 * @param municipalities - Lista de municipios donde buscar
 * @returns ID del municipio o undefined si no se encuentra
 */
export const findMunicipalityIdByName = (
  municipalityName: string | undefined,
  municipalities: Municipality[]
): number | undefined => {
  if (!municipalityName) {
    return undefined;
  }

  // Normalizar nombre: quitar tildes, convertir a minúsculas, trim
  const normalizedName = municipalityName
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();

  const municipality = municipalities.find((m) => {
    const normalizedMunicipalityName = m.name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();
    return normalizedMunicipalityName === normalizedName;
  });

  return municipality?.id;
};

/**
 * Busca los IDs reales de departamento y municipio usando nombres cuando no hay códigos DANE
 *
 * @param departmentName - Nombre del departamento
 * @param municipalityName - Nombre del municipio
 * @param departments - Lista de departamentos cargados
 * @param municipalitiesByDepartmentId - Map de municipios agrupados por departmentId
 * @returns Objeto con departmentId y municipalityId encontrados
 */
export const findLocationIdsByName = (
  departmentName: string | undefined,
  municipalityName: string | undefined,
  departments: Department[],
  municipalitiesByDepartmentId: Map<number, Municipality[]>
): { departmentId?: number; municipalityId?: number } => {
  // Buscar ID del departamento por nombre
  const departmentId = findDepartmentIdByName(departmentName, departments);

  if (!departmentId) {
    return {};
  }

  // Obtener municipios del departamento
  const municipalities = municipalitiesByDepartmentId.get(departmentId) ?? [];

  // Buscar ID del municipio por nombre
  const municipalityId = findMunicipalityIdByName(municipalityName, municipalities);

  return { departmentId, municipalityId };
};

/**
 * Busca un municipio por nombre en todos los departamentos disponibles
 * Útil cuando solo se tiene el nombre del municipio pero no el departamento
 *
 * @param municipalityName - Nombre del municipio a buscar (ej: "Bucaramanga")
 * @param departments - Lista de departamentos cargados
 * @param municipalitiesByDepartmentId - Map de municipios agrupados por departmentId
 * @returns Objeto con departmentId y municipalityId encontrados, o undefined si no se encuentra
 */
export const findMunicipalityAndDepartmentByName = (
  municipalityName: string | undefined,
  departments: Department[],
  municipalitiesByDepartmentId: Map<number, Municipality[]>
): { departmentId: number; municipalityId: number } | undefined => {
  if (!municipalityName) {
    return undefined;
  }

  // Normalizar nombre del municipio
  const normalizedName = municipalityName
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();

  // Buscar en todos los departamentos que tienen municipios cargados
  for (const [departmentId, municipalities] of municipalitiesByDepartmentId.entries()) {
    const municipality = municipalities.find((m) => {
      const normalizedMunicipalityName = m.name
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .trim();
      return normalizedMunicipalityName === normalizedName;
    });

    if (municipality) {
      return {
        departmentId,
        municipalityId: municipality.id,
      };
    }
  }

  return undefined;
};

/**
 * Tipo para la función que carga municipios de un departamento
 */
export type LoadMunicipalitiesFn = (departmentId: number) => Promise<{
  success: boolean;
  data?: Municipality[];
  error?: string;
  statusCode?: number;
}>;

/**
 * Tipo para la función que actualiza el mapa de municipios
 */
export type UpdateMunicipalitiesMapFn = (
  updater: (prev: Map<number, Municipality[]>) => Map<number, Municipality[]>
) => void;

/**
 * Resultado de la carga de municipios en lotes
 */
export interface LoadMunicipalitiesBatchResult {
  /** Mapa actualizado con los municipios cargados */
  updatedMap: Map<number, Municipality[]>;
  /** Departamento encontrado si se buscó un municipio específico */
  foundDepartment?: Department;
}

/**
 * Carga municipios de múltiples departamentos en lotes con límite de concurrencia.
 * 
 * Esta función elimina la duplicación de código para cargar municipios en paralelo.
 * Soporta búsqueda opcional de un municipio específico mientras carga.
 * 
 * @param departments - Lista de departamentos disponibles
 * @param municipalitiesMap - Mapa actual de municipios cargados (key: departmentId, value: Municipality[])
 * @param getMunicipalitiesAction - Función para cargar municipios de un departamento
 * @param setMunicipalitiesMap - Función para actualizar el mapa de municipios
 * @param municipalityName - (Opcional) Nombre del municipio a buscar mientras se cargan los departamentos
 * @param concurrentLimit - Límite de departamentos a cargar en paralelo (default: 5)
 * @returns Promise con el mapa actualizado y el departamento encontrado (si se buscó municipio)
 * 
 * @example
 * ```typescript
 * const result = await loadMunicipalitiesBatch(
 *   departments,
 *   municipalitiesMap,
 *   getMunicipalitiesAction,
 *   setMunicipalitiesMap,
 *   'Bucaramanga' // Buscar este municipio mientras carga
 * );
 * 
 * if (result.foundDepartment) {
 *   console.log(`Municipio encontrado en: ${result.foundDepartment.name}`);
 * }
 * ```
 */
export const loadMunicipalitiesBatch = async (
  departments: Department[],
  municipalitiesMap: Map<number, Municipality[]>,
  getMunicipalitiesAction: LoadMunicipalitiesFn,
  setMunicipalitiesMap: UpdateMunicipalitiesMapFn,
  municipalityName?: string,
  concurrentLimit: number = 5
): Promise<LoadMunicipalitiesBatchResult> => {
  // Filtrar departamentos que aún no están cargados
  const departmentsToLoad = departments.filter((dept) => !municipalitiesMap.has(dept.id));

  // Si no hay departamentos para cargar, retornar el mapa actual
  if (departmentsToLoad.length === 0) {
    return { updatedMap: municipalitiesMap };
  }

  // Normalizar nombre del municipio si se proporciona
  const normalizedMunicipalityName = municipalityName
    ? municipalityName
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .trim()
    : undefined;

  let foundDepartment: Department | undefined;
  
  // Mapa local para rastrear los municipios cargados durante esta ejecución
  const localMap = new Map(municipalitiesMap);

  // Cargar en lotes con límite de concurrencia
  for (let i = 0; i < departmentsToLoad.length; i += concurrentLimit) {
    const batch = departmentsToLoad.slice(i, i + concurrentLimit);

    const results = await Promise.allSettled(
      batch.map(async (department) => {
        try {
          const result = await getMunicipalitiesAction(department.id);
          if (result.success && result.data) {
            const municipalities = result.data;
            
            // Actualizar el estado de React
            setMunicipalitiesMap((prev) => new Map(prev).set(department.id, municipalities));
            
            // Actualizar el mapa local
            localMap.set(department.id, municipalities);

            // Si se busca un municipio específico, buscarlo en la lista recién cargada
            if (normalizedMunicipalityName) {
              const foundMunicipality = municipalities.find((m) => {
                const normalizedMunicipalityNameInList = m.name
                  .toLowerCase()
                  .normalize('NFD')
                  .replace(/[\u0300-\u036f]/g, '')
                  .trim();
                return normalizedMunicipalityNameInList === normalizedMunicipalityName;
              });

              if (foundMunicipality) {
                return { department, found: true };
              }
            }

            return { department, found: false };
          }
          return null;
        } catch {
          return null;
        }
      })
    );

    // Verificar si se encontró el municipio en este lote
    for (const result of results) {
      if (result.status === 'fulfilled' && result.value) {
        const { department, found } = result.value;
        if (found) {
          foundDepartment = department;
          break;
        }
      }
    }

    // Si se encontró el municipio, detener la búsqueda
    if (foundDepartment) {
      break;
    }
  }

  return {
    updatedMap: localMap,
    foundDepartment,
  };
};