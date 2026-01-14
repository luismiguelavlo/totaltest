/**
 * Interfaces de respuesta para los endpoints de ubicaciones geográficas
 *
 * Este módulo define los DTOs (Data Transfer Objects) que representan
 * las respuestas de la API de ubicaciones.
 *
 * @module LocationResponseInterfaces
 * @public
 */

/**
 * DTO de departamento en la respuesta de la API
 *
 * @public
 */
export interface DepartmentDTO {
  id: number;
  name: string;
  code: string;
}

/**
 * DTO de respuesta del endpoint GET /api/location/departments
 *
 * @public
 * @example
 * ```json
 * {
 *   "departments": [
 *     {
 *       "id": 5,
 *       "name": "Antioquia",
 *       "code": "05"
 *     }
 *   ]
 * }
 * ```
 */
export interface DepartmentsResponseDTO {
  departments: DepartmentDTO[];
}

/**
 * DTO de municipio en la respuesta de la API
 *
 * @public
 */
export interface MunicipalityDTO {
  id: number;
  name: string;
  code: string;
  departmentId?: number; // Puede venir en la respuesta
}

/**
 * DTO de respuesta del endpoint GET /api/location/departments/:id/municipalities
 *
 * @public
 * @example
 * ```json
 * {
 *   "departmentId": 28,
 *   "municipalities": [
 *     {
 *       "id": 68001,
 *       "name": "Bucaramanga",
 *       "code": "68001",
 *       "departmentId": 28
 *     }
 *   ]
 * }
 * ```
 */
export interface MunicipalitiesResponseDTO {
  departmentId: number;
  municipalities: MunicipalityDTO[];
}

