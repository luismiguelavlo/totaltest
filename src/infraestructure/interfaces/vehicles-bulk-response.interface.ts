/**
 * DTOs para las respuestas del endpoint de creación en bulk de vehículos
 */

/**
 * DTO de un vehículo individual en el request de creación en bulk
 */
export interface CreateVehicleRequestDTO {
  plate: string;
  model: number;
  displacement?: number;
  Brand_name?: string;
  line_name?: string;
  class_name?: string;
  body_name?: string;
  departmentId?: number;
  municipalityId?: number;
  vehicleType?: string;
}

/**
 * DTO del request completo para creación en bulk
 */
export interface CreateVehiclesBulkRequestDTO {
  vehicles: CreateVehicleRequestDTO[];
}

/**
 * DTO de un vehículo creado (respuesta de la API)
 */
export interface CreatedVehicleDTO {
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
  departmentId: number | null;
  municipalityId: number | null;
  createdAt: string;
  updatedAt: string;
}

/**
 * DTO de la respuesta completa del endpoint POST /vehicles/bulk
 */
export interface CreateVehiclesBulkResponseDTO {
  status: {
    code: number;
    message: string;
  };
  data: {
    vehicles: CreatedVehicleDTO[];
    total: number;
    created: number;
  };
}

