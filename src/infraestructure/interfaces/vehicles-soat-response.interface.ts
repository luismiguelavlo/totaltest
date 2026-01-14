/**
 * DTOs para el endpoint /vehicles/soat
 */


/**
 * Vehículo con SOAT en la respuesta
 */
export interface VehicleWithSoatExpirationDTO {
  id: string;
  plate: string;
  vehicleType: string;
  soatExpiration: string; // ISO date string
  createdAt?: string;
  updatedAt?: string;
}

/**
 * Response DTO para agregar fecha de expiración de SOAT
 */
export interface AddSoatExpirationResponseDTO {
  status: {
    code: number;
    message: string;
  };
  data: {
    vehicle: VehicleWithSoatExpirationDTO;
  };
}

