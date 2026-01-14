import {
  AddTechnicalInspectionExpirationResponse,
  VehicleWithTechnicalInspectionExpiration,
} from "@/core/entities/vehicle.entity";
import {
  AddTechnicalInspectionExpirationResponseDTO,
  VehicleWithTechnicalInspectionExpirationDTO,
} from "@/infraestructure/interfaces/vehicles-tecnicomecanico-response.interface";

/**
 * Mapea un DTO de vehículo con Tecnicomecánica a entidad de dominio
 */
export const mapVehicleWithTechnicalInspectionExpirationDTOToEntity = (
  dto: VehicleWithTechnicalInspectionExpirationDTO
): VehicleWithTechnicalInspectionExpiration => ({
  id: dto.id,
  plate: dto.plate,
  vehicleType: dto.vehicleType,
  technicalInspectionExpiration: dto.technicalInspectionExpiration,
  createdAt: dto.createdAt,
  updatedAt: dto.updatedAt,
});

/**
 * Mapea la respuesta DTO completa a entidad de dominio
 */
export const mapAddTechnicalInspectionExpirationResponseDTOToEntity = (
  dto: AddTechnicalInspectionExpirationResponseDTO
): AddTechnicalInspectionExpirationResponse => ({
  status: {
    code: dto.status.code,
    message: dto.status.message,
  },
  data: {
    vehicle: mapVehicleWithTechnicalInspectionExpirationDTOToEntity(dto.data.vehicle),
  },
});

