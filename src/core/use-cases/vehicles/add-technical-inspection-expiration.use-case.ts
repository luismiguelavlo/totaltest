import { HttpAdapter } from '@/config/http/http.adapter';
import {
  AddTechnicalInspectionExpirationInput,
  AddTechnicalInspectionExpirationResponse,
} from '@/core/entities/vehicle.entity';
import { AppError, AuthenticationError, ValidationError, RequestCancelledError, isAxiosHttpError } from '@/core/types/error.types';
import { AddTechnicalInspectionExpirationResponseDTO } from '@/infraestructure/interfaces/vehicles-tecnicomecanico-response.interface';
import { mapAddTechnicalInspectionExpirationResponseDTOToEntity } from '@/infraestructure/mappers/vehicles-tecnicomecanico.mappers';
import { logErrorToExternalService } from '@/utils/error-logger';
import axios from 'axios';

/**
 * Caso de uso para agregar fecha de expiración de Tecnicomecánica a un vehículo existente.
 *
 * Realiza una petición POST al endpoint `/vehicles/tecnicomecanico` para agregar
 * o actualizar la fecha de expiración de la Tecnicomecánica de un vehículo.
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
 * import { addTechnicalInspectionExpirationUseCase } from "@/core/use-cases/vehicles/add-technical-inspection-expiration.use-case";
 *
 * try {
 *   const response = await addTechnicalInspectionExpirationUseCase(totalBackendFetcher, {
 *     plate: "ABC123",
 *     date: "31-12-2025"
 *   });
 *   console.log(response.data.vehicle.technicalInspectionExpiration); // "2025-12-31T00:00:00.000Z"
 * } catch (error) {
 *   console.error("Error al agregar Tecnicomecánica:", error);
 * }
 * ```
 */
export const addTechnicalInspectionExpirationUseCase = async (
  fetcher: HttpAdapter,
  input: AddTechnicalInspectionExpirationInput
): Promise<AddTechnicalInspectionExpirationResponse> => {
  try {
    const dto = await fetcher.post<AddTechnicalInspectionExpirationResponseDTO>(
      "/vehicles/tecnicomecanico",
      {
        plate: input.plate,
        date: input.date,
      }
    );
    return mapAddTechnicalInspectionExpirationResponseDTOToEntity(dto);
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
      'addTechnicalInspectionExpirationUseCase',
      'addTechnicalInspectionExpiration',
      'Error al agregar la fecha de expiración de Tecnicomecánica [flat 37]'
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

