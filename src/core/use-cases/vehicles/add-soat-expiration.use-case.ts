import { HttpAdapter } from '@/config/http/http.adapter';
import {
  AddSoatExpirationInput,
  AddSoatExpirationResponse,
} from '@/core/entities/vehicle.entity';
import { AppError, AuthenticationError, ValidationError, RequestCancelledError, isAxiosHttpError } from '@/core/types/error.types';
import { AddSoatExpirationResponseDTO } from '@/infraestructure/interfaces/vehicles-soat-response.interface';
import { mapAddSoatExpirationResponseDTOToEntity } from '@/infraestructure/mappers/vehicles-soat.mappers';
import { logErrorToExternalService } from '@/utils/error-logger';
import axios from 'axios';

/**
 * Caso de uso para agregar fecha de expiración de SOAT a un vehículo existente.
 *
 * Realiza una petición POST al endpoint `/vehicles/soat` para agregar
 * o actualizar la fecha de expiración del SOAT de un vehículo.
 *
 * @param fetcher - Adaptador HTTP para realizar peticiones
 * @param input - Input con la placa del vehículo y la fecha de expiración en formato dd-MM-yyyy
 * @returns Promise que resuelve con la respuesta incluyendo el vehículo actualizado
 * @throws Error si la petición falla, el vehículo no existe (404) o el formato de fecha es inválido (422)
 *
 * @public
 * @example
 * ```ts
 * import { totalBackendFetcher } from "@/config/total_backend.adapter";
 * import { addSoatExpirationUseCase } from "@/core/use-cases/vehicles/add-soat-expiration.use-case";
 *
 * try {
 *   const response = await addSoatExpirationUseCase(totalBackendFetcher, {
 *     plate: "ABC123",
 *     date: "31-12-2025"
 *   });
 *   console.log(response.data.vehicle.soatExpiration); // "2025-12-31T00:00:00.000Z"
 * } catch (error) {
 *   console.error("Error al agregar SOAT:", error);
 * }
 * ```
 */
export const addSoatExpirationUseCase = async (
  fetcher: HttpAdapter,
  input: AddSoatExpirationInput
): Promise<AddSoatExpirationResponse> => {
  try {
    const dto = await fetcher.post<AddSoatExpirationResponseDTO>(
      "/vehicles/soat",
      {
        plate: input.plate,
        date: input.date,
      }
    );
    return mapAddSoatExpirationResponseDTOToEntity(dto);
  } catch (error: unknown) {
    if (axios.isCancel(error)) {
      throw new RequestCancelledError();
    }

    if (isAxiosHttpError(error) && error.response?.status === 401) {
      throw new AuthenticationError();
    }

    if (isAxiosHttpError(error) && error.response?.status === 400) {
      const validationErrors = error.response?.data?.errors;
      const message = error.response?.data?.message ?? 'Error de validación';
      throw new ValidationError(message, validationErrors);
    }

    logErrorToExternalService(
      error,
      'addSoatExpirationUseCase',
      'addSoatExpiration',
      'Error al agregar la fecha de expiración de SOAT [flat 36]'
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

