/**
 * Entidades de dominio para ubicaciones geográficas (Departamentos y Municipios)
 *
 * Este módulo contiene las entidades del dominio que representan
 * los conceptos de negocio relacionados con ubicaciones geográficas
 * de Colombia.
 *
 * @module LocationEntities
 * @public
 */

/**
 * Representa un departamento de Colombia
 *
 * @public
 * @example
 * ```ts
 * const department: Department = {
 *   id: 28,
 *   name: "Santander",
 *   code: "68"
 * };
 * ```
 */
export interface Department {
  /** ID único del departamento */
  id: number;
  /** Nombre del departamento */
  name: string;
  /** Código del departamento (formato DANE) */
  code: string;
}

/**
 * Representa un municipio de Colombia
 *
 * @public
 * @example
 * ```ts
 * const municipality: Municipality = {
 *   id: 68001,
 *   name: "Bucaramanga",
 *   code: "68001",
 *   departmentId: 28
 * };
 * ```
 */
export interface Municipality {
  /** ID único del municipio */
  id: number;
  /** Nombre del municipio */
  name: string;
  /** Código del municipio (formato DANE) */
  code: string;
  /** ID del departamento al que pertenece */
  departmentId: number;
}

/**
 * Opción para dropdowns de departamentos
 *
 * @public
 */
export interface DepartmentOption {
  label: string;
  value: number; // ID del departamento
  code: string; // Código DANE
}

/**
 * Opción para dropdowns de municipios
 *
 * @public
 */
export interface MunicipalityOption {
  label: string;
  value: number; // ID del municipio
  code: string; // Código DANE
  departmentId: number;
}

