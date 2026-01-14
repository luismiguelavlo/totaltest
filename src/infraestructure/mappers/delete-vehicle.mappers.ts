/**
 * Mappers para transformar DTOs de eliminación de vehículo a entidades de dominio
 */

import { DeleteVehicleResponse } from "@/core/entities/vehicle.entity";
import { DeleteVehicleResponseDTO } from "@/infraestructure/interfaces/delete-vehicle-response.interface";

/**
 * Mapea el DTO de respuesta de eliminación de vehículo a la entidad de dominio
 *
 * @param dto - DTO de respuesta de la API
 * @returns Entidad de dominio DeleteVehicleResponse
 */
export const mapDeleteVehicleResponseDTOToEntity = (
  dto: DeleteVehicleResponseDTO
): DeleteVehicleResponse => {
  return {
    status: {
      code: dto.status.code,
      message: dto.status.message,
    },
  };
};

