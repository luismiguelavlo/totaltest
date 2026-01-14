/**
 * Caso de uso: Actualizar configuraciones de alerta masivamente
 *
 * Este caso de uso actualiza TODAS las configuraciones de alerta de un tipo específico
 * (vehicles o immovables) para el usuario autenticado.
 *
 * @module UseCases
 * @public
 */

import { HttpAdapter } from '@/config/http/http.adapter';
import { AlertConfiguration, UpdateBulkAlertConfigurationInput } from '@/core/entities/alert.entity';
import { AppError, AuthenticationError, ValidationError, RequestCancelledError, isAxiosHttpError } from '@/core/types/error.types';
import {
  UpdateBulkAlertConfigurationRequestDTO,
  UpdateBulkAlertConfigurationResponseDTO,
} from '@/infraestructure/interfaces/alert-response.interface';
import { mapAlertConfigurationDTOToEntity } from '@/infraestructure/mappers/alert.mappers';
import { logErrorToExternalService } from '@/utils/error-logger';
import axios from 'axios';

/**
 * Resultado de actualización masiva de alertas
 */
export interface UpdateBulkAlertConfigurationResult {
  count: number;
  type: "vehicles" | "immovables";
  configurations: AlertConfiguration[];
}

/**
 * Actualiza TODAS las configuraciones de alerta de un tipo específico
 *
 * Realiza una petición PATCH al endpoint `/api/alerts/configurations/:alertTimeId` para
 * actualizar todas las configuraciones de alerta del tipo especificado para el usuario autenticado.
 *
 * @param fetcher - Adapter HTTP inyectado (cumple con `HttpAdapter`)
 * @param input - Datos para actualizar las configuraciones (alertTimeId, type, y opcionalmente notificationChannels e isActive)
 * @returns Resultado con count, type y array de configuraciones actualizadas
 * @throws {Error} Cuando la petición falla, el alert time no existe, o no hay configuraciones del tipo
 *
 * @example
 * ```typescript
 * import { totalBackendFetcher } from '@/config/total_backend.adapter';
 * import { updateBulkAlertConfigurationUseCase } from '@/core/use-cases/alerts/update-bulk-alert-configuration.use-case';
 *
 * try {
 *   const result = await updateBulkAlertConfigurationUseCase(totalBackendFetcher, {
 *     alertTimeId: "a1b2c3d4-1234-5678-90ab-cdef12345678",
 *     type: "vehicles",
 *     notificationChannels: ["email", "push"],
 *     isActive: true
 *   });
 *   console.log(`Se actualizaron ${result.count} configuraciones`);
 * } catch (error) {
 *   console.error("Error al actualizar configuraciones:", error);
 * }
 * ```
 *
 * @remarks
 * Este endpoint requiere autenticación.
 * Actualiza TODAS las configuraciones del tipo especificado para el usuario autenticado.
 * El alertTimeId se aplica a todas las configuraciones del tipo.
 * nextCheckDate se recalcula automáticamente basado en el nuevo alertTimeId.
 */
export const updateBulkAlertConfigurationUseCase = async (
  fetcher: HttpAdapter,
  input: UpdateBulkAlertConfigurationInput
): Promise<UpdateBulkAlertConfigurationResult> => {
  try {
    const requestBody: UpdateBulkAlertConfigurationRequestDTO = {
      type: input.type,
    };

    if (input.notificationChannels !== undefined) {
      requestBody.notificationChannels = input.notificationChannels;
    }
    if (input.isActive !== undefined) {
      requestBody.isActive = input.isActive;
    }

    const dto = await fetcher.patch<UpdateBulkAlertConfigurationResponseDTO>(
      `/alerts/configurations/${input.alertTimeId}`,
      requestBody as unknown as Record<string, unknown>
    );

    return {
      count: dto.data.count,
      type: dto.data.type,
      configurations: dto.data.configurations.map(mapAlertConfigurationDTOToEntity),
    };
  } catch (error: unknown) {
    if (axios.isCancel(error)) {
      throw new RequestCancelledError();
    }

    if (isAxiosHttpError(error) && error.response?.status === 401) {
      throw new AuthenticationError();
    }

    if (isAxiosHttpError(error) && error.response?.status === 400) {
      const backendErrors = error.response?.data?.errors;
      const message = error.response?.data?.message ?? 'Error de validación';
      throw new ValidationError(message, backendErrors);
    }

    logErrorToExternalService(
      error,
      'UpdateBulkAlertConfigurationUseCase',
      'updateBulkAlertConfiguration',
      'Error al actualizar configuraciones de alerta masivamente [flat 10]'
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

