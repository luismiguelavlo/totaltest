import { HttpAdapter } from '@/config/http/http.adapter';
import { VehiclesByDocumentResponse } from '@/core/entities/vehicle.entity';
import { AppError, AuthenticationError, RequestCancelledError, isAxiosHttpError } from '@/core/types/error.types';
import { VehiclesByDocumentResponseDTO } from '@/infraestructure/interfaces/vehicles-by-document-response.interface';
import { mapVehiclesByDocumentResponseDTOToEntity } from '@/infraestructure/mappers/vehicles-by-document.mappers';
import { logErrorToExternalService } from '@/utils/error-logger';
import axios from 'axios';

/**
 * Parámetros de entrada para obtener vehículos por documento
 */
export interface GetVehiclesByDocumentInput {
  cliente: number;
  documento: string;
}

/**
 * Caso de uso para obtener vehículos asociados a un documento.
 *
 * Realiza una petición GET al endpoint `/v1/vehiculos/por-documento` para obtener
 * todos los vehículos asociados a un número de documento específico.
 *
 * @param fetcher - Adaptador HTTP para realizar peticiones
 * @param input - Parámetros de entrada (cliente y documento)
 * @returns Promise que resuelve con la respuesta completa incluyendo los vehículos
 * @throws Error si la petición falla o hay un error de red
 *
 * @public
 * @example
 * ```ts
 * import { totalIuvaFetcher } from "@/config/total-iuva.adapter";
 * import { getVehiclesByDocumentUseCase } from "@/core/use-cases/vehicles/get-vehicles-by-document.use-case";
 *
 * try {
 *   const response = await getVehiclesByDocumentUseCase(totalIuvaFetcher, {
 *     cliente: 1,
 *     documento: "91041043"
 *   });
 *   console.log(response.vehiculos); // Array de vehículos
 * } catch (error) {
 *   console.error("Error al obtener vehículos:", error);
 * }
 * ```
 */
export const getVehiclesByDocumentUseCase = async (
  fetcher: HttpAdapter,
  input: GetVehiclesByDocumentInput
): Promise<VehiclesByDocumentResponse> => {
  try {
    // Usar el fetcher directamente - el adapter usa URL directa HTTP tanto en cliente como servidor
    const url = `/vehiculos/por-documento?cliente=${input.cliente}&documento=${input.documento}`;

    const dto = await fetcher.get<VehiclesByDocumentResponseDTO>(url);

    return mapVehiclesByDocumentResponseDTOToEntity(dto);
  } catch (error: unknown) {
    if (axios.isCancel(error)) {
      throw new RequestCancelledError();
    }

    if (isAxiosHttpError(error) && error.response?.status === 401) {
      throw new AuthenticationError();
    }

    logErrorToExternalService(
      error,
      'getVehiclesByDocumentUseCase',
      'getVehiclesByDocument',
      'Error al obtener vehículos por documento [flat 43]'
    );

    throw new AppError(
      isAxiosHttpError(error) ? error.response?.data?.message ?? 'Error desconocido' : 'Error desconocido',
      isAxiosHttpError(error) ? error.response?.status ?? 500 : 500
    );
  }
};
