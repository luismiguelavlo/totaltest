import { HttpAdapter } from '@/config/http/http.adapter';
import { DeleteVehicleResponse } from '@/core/entities/vehicle.entity';
import { AppError, AuthenticationError, RequestCancelledError, isAxiosHttpError } from '@/core/types/error.types';
import { DeleteVehicleResponseDTO } from '@/infraestructure/interfaces/delete-vehicle-response.interface';
import { mapDeleteVehicleResponseDTOToEntity } from '@/infraestructure/mappers/delete-vehicle.mappers';
import { logErrorToExternalService } from '@/utils/error-logger';
import axios from 'axios';

/**
 * Caso de uso para eliminar un vehículo (soft delete).
 *
 * Realiza una petición DELETE al endpoint `/vehicles/:id` para eliminar
 * un vehículo perteneciente al usuario autenticado. El vehículo no se
 * elimina físicamente de la base de datos, sino que se marca como eliminado
 * estableciendo el campo `deleted_at`.
 *
 * @param fetcher - Adaptador HTTP para realizar peticiones
 * @param vehicleId - ID único del vehículo a eliminar (UUID)
 * @returns Promise que resuelve con la respuesta de eliminación
 * @throws Error si la petición falla o hay un error de red
 *
 * @public
 * @example
 * ```ts
 * import { totalBackendFetcher } from "@/config/total_backend.adapter";
 * import { deleteVehicleUseCase } from "@/core/use-cases/vehicles/delete-vehicle.use-case";
 *
 * try {
 *   const response = await deleteVehicleUseCase(
 *     totalBackendFetcher,
 *     "550e8400-e29b-41d4-a716-446655440000"
 *   );
 *   console.log(response.status.message); // "Vehicle deleted successfully"
 * } catch (error) {
 *   console.error("Error al eliminar vehículo:", error);
 * }
 * ```
 */
export const deleteVehicleUseCase = async (
  fetcher: HttpAdapter,
  vehicleId: string
): Promise<DeleteVehicleResponse> => {
  try {
    // Validar que el ID no esté vacío
    if (!vehicleId || vehicleId.trim() === "") {
      throw new Error("El ID del vehículo es requerido");
    }

    const dto = await fetcher.delete<DeleteVehicleResponseDTO>(
      `/vehicles/${vehicleId}`
    );

    return mapDeleteVehicleResponseDTOToEntity(dto);
  } catch (error: unknown) {
    if (axios.isCancel(error)) {
      throw new RequestCancelledError();
    }

    if (isAxiosHttpError(error) && error.response?.status === 401) {
      throw new AuthenticationError();
    }

    logErrorToExternalService(
      error,
      'deleteVehicleUseCase',
      'deleteVehicle',
      'Error al eliminar vehículo [flat 39]'
    );

    throw new AppError(
      isAxiosHttpError(error)
        ? error.response?.data?.message ?? 'Error desconocido'
        : 'Error desconocido',
      isAxiosHttpError(error)
        ? error.response?.status ?? 500
        : 500
    );
  }
};

