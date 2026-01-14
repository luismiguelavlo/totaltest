import {
  AddSoatExpirationResponse,
  VehicleWithSoatExpiration,
} from "@/core/entities/vehicle.entity";
import {
  AddSoatExpirationResponseDTO,
  VehicleWithSoatExpirationDTO,
} from "@/infraestructure/interfaces/vehicles-soat-response.interface";

/**
 * Mapea un DTO de vehículo con SOAT a entidad de dominio
 */
export const mapVehicleWithSoatExpirationDTOToEntity = (
  dto: VehicleWithSoatExpirationDTO
): VehicleWithSoatExpiration => ({
  id: dto.id,
  plate: dto.plate,
  vehicleType: dto.vehicleType,
  soatExpiration: dto.soatExpiration,
  createdAt: dto.createdAt,
  updatedAt: dto.updatedAt,
});

/**
 * Mapea la respuesta DTO completa a entidad de dominio
 */
export const mapAddSoatExpirationResponseDTOToEntity = (
  dto: AddSoatExpirationResponseDTO
): AddSoatExpirationResponse => ({
  status: {
    code: dto.status.code,
    message: dto.status.message,
  },
  data: {
    vehicle: mapVehicleWithSoatExpirationDTOToEntity(dto.data.vehicle),
  },
});

