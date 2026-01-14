/**
 * DTOs para el endpoint /vehicles/tecnicomecanico
 */

/**
 * Vehículo con Tecnicomecánica en la respuesta
 */
export interface VehicleWithTechnicalInspectionExpirationDTO {
  id: string;
  plate: string;
  vehicleType?: string;
  technicalInspectionExpiration: string; // ISO date string
  createdAt?: string;
  updatedAt?: string;
}

/**
 * Response DTO para agregar fecha de expiración de Tecnicomecánica
 */
export interface AddTechnicalInspectionExpirationResponseDTO {
  status: {
    code: number;
    message: string;
  };
  data: {
    vehicle: VehicleWithTechnicalInspectionExpirationDTO;
  };
}

