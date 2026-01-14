import { Department, Municipality, DepartmentOption, MunicipalityOption } from "@/core/entities/location.entity";
import { DepartmentsResponseDTO, MunicipalitiesResponseDTO, DepartmentDTO, MunicipalityDTO } from "@/infraestructure/interfaces/location-response.interface";

/**
 * Mapea un DTO de departamento a la entidad de dominio
 *
 * @param dto - DTO de departamento de la API
 * @returns Entidad Department
 *
 * @public
 * @example
 * ```ts
 * const department = mapDepartmentDTOToEntity({
 *   id: 28,
 *   name: "Santander",
 *   code: "68"
 * });
 * ```
 */
export const mapDepartmentDTOToEntity = (dto: DepartmentDTO): Department => ({
  id: dto.id,
  name: dto.name,
  code: dto.code,
});

/**
 * Mapea una lista de DTOs de departamentos a entidades
 *
 * @param dtos - Array de DTOs de departamentos
 * @returns Array de entidades Department
 *
 * @public
 */
export const mapDepartmentsDTOToEntities = (dtos: DepartmentDTO[]): Department[] => {
  return dtos.map(mapDepartmentDTOToEntity);
};

/**
 * Mapea la respuesta completa de departamentos a entidades
 *
 * @param response - Respuesta completa de la API
 * @returns Array de entidades Department
 *
 * @public
 */
export const mapDepartmentsResponseToEntities = (response: DepartmentsResponseDTO): Department[] => {
  return mapDepartmentsDTOToEntities(response.departments);
};

/**
 * Mapea un DTO de municipio a la entidad de dominio
 *
 * @param dto - DTO de municipio de la API
 * @param departmentId - ID del departamento (si no viene en el DTO)
 * @returns Entidad Municipality
 *
 * @public
 * @example
 * ```ts
 * const municipality = mapMunicipalityDTOToEntity({
 *   id: 68001,
 *   name: "Bucaramanga",
 *   code: "68001"
 * }, 28);
 * ```
 */
export const mapMunicipalityDTOToEntity = (dto: MunicipalityDTO, departmentId?: number): Municipality => ({
  id: dto.id,
  name: dto.name,
  code: dto.code,
  departmentId: dto.departmentId ?? departmentId ?? 0,
});

/**
 * Mapea una lista de DTOs de municipios a entidades
 *
 * @param dtos - Array de DTOs de municipios
 * @param departmentId - ID del departamento (si no viene en los DTOs)
 * @returns Array de entidades Municipality
 *
 * @public
 */
export const mapMunicipalitiesDTOToEntities = (dtos: MunicipalityDTO[], departmentId?: number): Municipality[] => {
  return dtos.map(dto => mapMunicipalityDTOToEntity(dto, departmentId));
};

/**
 * Mapea la respuesta completa de municipios a entidades
 *
 * @param response - Respuesta completa de la API
 * @returns Array de entidades Municipality
 *
 * @public
 */
export const mapMunicipalitiesResponseToEntities = (response: MunicipalitiesResponseDTO): Municipality[] => {
  return mapMunicipalitiesDTOToEntities(response.municipalities, response.departmentId);
};

/**
 * Convierte una entidad Department a una opción de dropdown
 *
 * @param department - Entidad Department
 * @returns Opción para dropdown
 *
 * @public
 */
export const mapDepartmentToOption = (department: Department): DepartmentOption => ({
  label: department.name,
  value: department.id,
  code: department.code,
});

/**
 * Convierte una entidad Municipality a una opción de dropdown
 *
 * @param municipality - Entidad Municipality
 * @returns Opción para dropdown
 *
 * @public
 */
export const mapMunicipalityToOption = (municipality: Municipality): MunicipalityOption => ({
  label: municipality.name,
  value: municipality.id,
  code: municipality.code,
  departmentId: municipality.departmentId,
});

/**
 * Convierte un array de entidades Department a opciones de dropdown
 *
 * @param departments - Array de entidades Department
 * @returns Array de opciones para dropdown
 *
 * @public
 */
export const mapDepartmentsToOptions = (departments: Department[]): DepartmentOption[] => {
  return departments.map(mapDepartmentToOption);
};

/**
 * Convierte un array de entidades Municipality a opciones de dropdown
 *
 * @param municipalities - Array de entidades Municipality
 * @returns Array de opciones para dropdown
 *
 * @public
 */
export const mapMunicipalitiesToOptions = (municipalities: Municipality[]): MunicipalityOption[] => {
  return municipalities.map(mapMunicipalityToOption);
};

