/**
 * DTOs para las respuestas del endpoint /vehicles/me
 */

/**
 * DTO de departamento embebido
 */
export interface EmbeddedDepartmentDTO {
  id: number;
  name: string;
  code: string;
}

/**
 * DTO de municipio embebido
 */
export interface EmbeddedMunicipalityDTO {
  id: number;
  name: string;
  code: string;
  departmentId: number;
}

/**
 * DTO de deuda asociada a un vehículo
 */
export interface VehicleDebtDTO {
  debtType: string;
  startDate: string;
  endDate: string;
  hasPaid: boolean;
  paidDate: string | null;
  notes: string | null;
}

/**
 * DTO de vehículo del usuario
 */
export interface UserVehicleDTO {
  id: string;
  plate: string;
  vehicleType: string;
  brand: string;
  model: string;
  year: number;
  displacement: number | null;
  brandName: string;
  className: string | null;
  bodyName: string | null;
  department: EmbeddedDepartmentDTO | null;
  municipality: EmbeddedMunicipalityDTO | null;
  debts: VehicleDebtDTO[];
  soatExpiration?: string | null; // ISO date string (opcional, viene después de agregar SOAT)
  technicalInspectionExpiration?: string | null; // ISO date string (opcional, viene después de agregar Tecnicomecánica)
  createdAt: string;
  updatedAt: string;
}

/**
 * DTO de metadata de paginación
 */
export interface PaginationMetadataDTO {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

/**
 * DTO de respuesta del endpoint GET /vehicles/me
 */
export interface UserVehiclesResponseDTO {
  status: {
    code: number;
    message: string;
  };
  data: {
    vehicles: UserVehicleDTO[];
    total: number;
    pagination?: PaginationMetadataDTO;
  };
}

