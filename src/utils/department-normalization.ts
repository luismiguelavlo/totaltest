/**
 * Utilidades para normalización de nombres de departamentos
 * 
 * Este módulo contiene funciones para convertir códigos DANE, IDs numéricos
 * y búsquedas por municipio a nombres de departamentos normalizados.
 * 
 * @module utils/department-normalization
 */

import { Department, Municipality } from '@/core/entities/location.entity';
import {
  findDepartmentIdByDaneCode,
  findMunicipalityAndDepartmentByName,
  type LoadMunicipalitiesFn,
  type UpdateMunicipalitiesMapFn,
  loadMunicipalitiesBatch,
} from '@/helpers/vehicle-location.helper';
import { getDepartmentNameById } from '@/helpers/vehiclePayments.utils';

/**
 * Extrae el nombre del departamento desde un código DANE.
 * 
 * @param daneCode - Código DANE del departamento (ej: "68")
 * @param departments - Lista de departamentos cargados
 * @returns Nombre del departamento o null si no se encuentra
 * 
 * @example
 * ```typescript
 * const deptName = extractDepartmentFromDaneCode("68", departments);
 * // Retorna: "Santander" o null
 * ```
 */
export const extractDepartmentFromDaneCode = (
  daneCode: string,
  departments: Department[]
): string | null => {
  const trimmedCode = daneCode.trim();
  if (!trimmedCode) return null;

  const deptId = findDepartmentIdByDaneCode(trimmedCode, departments);
  if (!deptId) return null;

  const deptName = getDepartmentNameById(deptId, departments);
  return deptName;
};

/**
 * Extrae el nombre del departamento desde un ID numérico.
 * 
 * @param numericId - ID numérico del departamento (ej: "28")
 * @param departments - Lista de departamentos cargados
 * @returns Nombre del departamento o null si no se encuentra
 * 
 * @example
 * ```typescript
 * const deptName = extractDepartmentFromNumericId("28", departments);
 * // Retorna: "Santander" o null
 * ```
 */
export const extractDepartmentFromNumericId = (
  numericId: string,
  departments: Department[]
): string | null => {
  const trimmedId = numericId.trim();
  if (!trimmedId) return null;

  const deptId = parseInt(trimmedId, 10);
  if (isNaN(deptId)) return null;

  const deptName = getDepartmentNameById(deptId, departments);
  return deptName;
};

/**
 * Busca el nombre del departamento usando el nombre de un municipio.
 * 
 * Realiza una búsqueda exhaustiva cargando municipios de todos los departamentos
 * si es necesario hasta encontrar el municipio y su departamento correspondiente.
 * 
 * @param municipalityName - Nombre del municipio a buscar
 * @param departments - Lista de departamentos cargados
 * @param municipalitiesMap - Mapa actual de municipios cargados
 * @param getMunicipalitiesAction - Función para cargar municipios
 * @param setMunicipalitiesMap - Función para actualizar el mapa de municipios
 * @returns Nombre del departamento o null si no se encuentra
 * 
 * @example
 * ```typescript
 * const deptName = await findDepartmentByMunicipality(
 *   "Bucaramanga",
 *   departments,
 *   municipalitiesMap,
 *   getMunicipalitiesAction,
 *   setMunicipalitiesMap
 * );
 * // Retorna: "Santander" o null
 * ```
 */
export const findDepartmentByMunicipality = async (
  municipalityName: string | undefined,
  departments: Department[],
  municipalitiesMap: Map<number, Municipality[]>,
  getMunicipalitiesAction: LoadMunicipalitiesFn,
  setMunicipalitiesMap: UpdateMunicipalitiesMapFn
): Promise<string | null> => {
  if (!municipalityName) return null;

  // Primero intentar buscar en los municipios ya cargados
  let locationInfo = findMunicipalityAndDepartmentByName(
    municipalityName,
    departments,
    municipalitiesMap
  );

  // Si no se encuentra, cargar todos los departamentos y buscar
  if (!locationInfo) {
    const result = await loadMunicipalitiesBatch(
      departments,
      municipalitiesMap,
      getMunicipalitiesAction,
      setMunicipalitiesMap,
      municipalityName
    );

    // Si se encontró el departamento durante la carga, usarlo
    if (result.foundDepartment) {
      return result.foundDepartment.name;
    }

    // Buscar nuevamente con el mapa actualizado
    locationInfo = findMunicipalityAndDepartmentByName(
      municipalityName,
      departments,
      result.updatedMap
    );
  }

  if (locationInfo) {
    const foundDepartment = departments.find((d) => d.id === locationInfo!.departmentId);
    return foundDepartment?.name ?? null;
  }

  return null;
};

/**
 * Normaliza el nombre de un departamento.
 * 
 * Esta función maneja múltiples formatos de entrada:
 * - Código DANE (1-3 dígitos, ej: "68")
 * - ID numérico (más de 3 dígitos, ej: "28")
 * - Nombre del departamento (ej: "Santander")
 * 
 * Si el formato no es reconocible como nombre, intenta buscar el departamento
 * usando el municipio proporcionado como fallback.
 * 
 * @param departmentName - Nombre, código DANE o ID del departamento
 * @param municipalityName - (Opcional) Nombre del municipio para búsqueda fallback
 * @param departments - Lista de departamentos cargados
 * @param municipalitiesMap - Mapa actual de municipios cargados
 * @param getMunicipalitiesAction - Función para cargar municipios
 * @param setMunicipalitiesMap - Función para actualizar el mapa de municipios
 * @returns Nombre normalizado del departamento o null si no se encuentra
 * 
 * @example
 * ```typescript
 * // Código DANE
 * const deptName = await normalizeDepartmentName(
 *   "68",
 *   "Bucaramanga",
 *   departments,
 *   municipalitiesMap,
 *   getMunicipalitiesAction,
 *   setMunicipalitiesMap
 * );
 * // Retorna: "Santander"
 * 
 * // ID numérico
 * const deptName2 = await normalizeDepartmentName(
 *   "28",
 *   undefined,
 *   departments,
 *   municipalitiesMap,
 *   getMunicipalitiesAction,
 *   setMunicipalitiesMap
 * );
 * // Retorna: "Santander" o null
 * 
 * // Nombre directo
 * const deptName3 = await normalizeDepartmentName(
 *   "Santander",
 *   undefined,
 *   departments,
 *   municipalitiesMap,
 *   getMunicipalitiesAction,
 *   setMunicipalitiesMap
 * );
 * // Retorna: "Santander"
 * ```
 */
/**
 * Busca el departamento desde el municipio como fallback
 */
const findDepartmentByMunicipalityFallback = async (
  municipalityName: string | undefined,
  departments: Department[],
  municipalitiesMap: Map<number, Municipality[]>,
  getMunicipalitiesAction: LoadMunicipalitiesFn,
  setMunicipalitiesMap: UpdateMunicipalitiesMapFn
): Promise<string | null> => {
  if (!municipalityName) {
    return null;
  }
  return await findDepartmentByMunicipality(
    municipalityName,
    departments,
    municipalitiesMap,
    getMunicipalitiesAction,
    setMunicipalitiesMap
  );
};

/**
 * Maneja el caso cuando no hay departmentName
 */
const handleNoDepartmentName = async (
  municipalityName: string | undefined,
  departments: Department[],
  municipalitiesMap: Map<number, Municipality[]>,
  getMunicipalitiesAction: LoadMunicipalitiesFn,
  setMunicipalitiesMap: UpdateMunicipalitiesMapFn
): Promise<string | null> => {
  return await findDepartmentByMunicipalityFallback(
    municipalityName,
    departments,
    municipalitiesMap,
    getMunicipalitiesAction,
    setMunicipalitiesMap
  );
};

/**
 * Maneja el caso de código DANE
 */
const handleDaneCode = async (
  trimmedDeptName: string,
  municipalityName: string | undefined,
  departments: Department[],
  municipalitiesMap: Map<number, Municipality[]>,
  getMunicipalitiesAction: LoadMunicipalitiesFn,
  setMunicipalitiesMap: UpdateMunicipalitiesMapFn
): Promise<string | null> => {
  const deptName = extractDepartmentFromDaneCode(trimmedDeptName, departments);
  
  if (deptName) {
    return deptName;
  }

  // Si no se encontró por código DANE, buscar desde el municipio (fallback)
  return await findDepartmentByMunicipalityFallback(
    municipalityName,
    departments,
    municipalitiesMap,
    getMunicipalitiesAction,
    setMunicipalitiesMap
  );
};

/**
 * Maneja el caso de ID numérico
 */
const handleNumericId = async (
  trimmedDeptName: string,
  municipalityName: string | undefined,
  departments: Department[],
  municipalitiesMap: Map<number, Municipality[]>,
  getMunicipalitiesAction: LoadMunicipalitiesFn,
  setMunicipalitiesMap: UpdateMunicipalitiesMapFn
): Promise<string | null> => {
  const deptName = extractDepartmentFromNumericId(trimmedDeptName, departments);
  
  if (deptName) {
    return deptName;
  }

  // Si no se encontró por ID, buscar desde el municipio (fallback)
  return await findDepartmentByMunicipalityFallback(
    municipalityName,
    departments,
    municipalitiesMap,
    getMunicipalitiesAction,
    setMunicipalitiesMap
  );
};

/**
 * Maneja el caso de nombre de departamento
 */
const handleDepartmentName = (
  trimmedDeptName: string,
  municipalityName: string | undefined,
  departments: Department[],
  municipalitiesMap: Map<number, Municipality[]>,
  getMunicipalitiesAction: LoadMunicipalitiesFn,
  setMunicipalitiesMap: UpdateMunicipalitiesMapFn
): Promise<string | null> => {
  // Si no es solo números, es un nombre válido
  if (!/^\d+$/.test(trimmedDeptName)) {
    return Promise.resolve(trimmedDeptName);
  }

  // Si llegamos aquí y hay municipalityName, intentar buscar desde el municipio
  return findDepartmentByMunicipalityFallback(
    municipalityName,
    departments,
    municipalitiesMap,
    getMunicipalitiesAction,
    setMunicipalitiesMap
  );
};

export const normalizeDepartmentName = async (
  departmentName: string | undefined,
  municipalityName: string | undefined,
  departments: Department[],
  municipalitiesMap: Map<number, Municipality[]>,
  getMunicipalitiesAction: LoadMunicipalitiesFn,
  setMunicipalitiesMap: UpdateMunicipalitiesMapFn
): Promise<string | null> => {
  if (!departmentName) {
    return await handleNoDepartmentName(
      municipalityName,
      departments,
      municipalitiesMap,
      getMunicipalitiesAction,
      setMunicipalitiesMap
    );
  }

  const trimmedDeptName = departmentName.trim();
  
  // Verificar si es un código DANE (1-3 dígitos) o un ID numérico
  const isDaneCode = /^\d{1,3}$/.test(trimmedDeptName);
  const isNumericId = /^\d+$/.test(trimmedDeptName);

  // Si es un código DANE, intentar extraer el nombre
  if (isDaneCode) {
    return await handleDaneCode(
      trimmedDeptName,
      municipalityName,
      departments,
      municipalitiesMap,
      getMunicipalitiesAction,
      setMunicipalitiesMap
    );
  }

  // Si es un ID numérico (más de 3 dígitos), intentar extraer el nombre
  if (isNumericId && !isDaneCode) {
    return await handleNumericId(
      trimmedDeptName,
      municipalityName,
      departments,
      municipalitiesMap,
      getMunicipalitiesAction,
      setMunicipalitiesMap
    );
  }

  // Si no es numérico, asumir que es un nombre de departamento
  return await handleDepartmentName(
    trimmedDeptName,
    municipalityName,
    departments,
    municipalitiesMap,
    getMunicipalitiesAction,
    setMunicipalitiesMap
  );
};

