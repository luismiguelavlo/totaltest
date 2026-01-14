/**
 * Caso de uso: Obtener opciones de tiempo de alerta
 *
 * Este caso de uso obtiene todas las opciones de tiempo de alerta disponibles
 * (e.g., "1 día antes", "7 días antes", etc.) desde el endpoint /api/alerts/times.
 *
 * @module UseCases
 * @public
 */

import { HttpAdapter } from '@/config/http/http.adapter';
import { AlertTime } from '@/core/entities/alert.entity';
import { AppError, AuthenticationError, RequestCancelledError, isAxiosHttpError } from '@/core/types/error.types';
import { GetAlertTimesResponseDTO } from '@/infraestructure/interfaces/alert-response.interface';
import { mapGetAlertTimesDTOToEntities } from '@/infraestructure/mappers/alert.mappers';
import { logErrorToExternalService } from '@/utils/error-logger';
import axios from 'axios';

/**
 * Obtiene todas las opciones de tiempo de alerta disponibles
 *
 * Realiza una petición GET al endpoint `/api/alerts/times` para obtener
 * todas las opciones de tiempo de alerta configuradas en el sistema.
 *
 * @param fetcher - Adapter HTTP inyectado (cumple con `HttpAdapter`)
 * @returns Array de entidades `AlertTime` con todas las opciones disponibles
 * @throws {Error} Cuando la petición falla o se produce un error de red
 *
 * @example
 * ```typescript
 * import { totalBackendFetcher } from '@/config/total_backend.adapter';
 * import { getAlertTimesUseCase } from '@/core/use-cases/alerts/get-alert-times.use-case';
 *
 * try {
 *   const alertTimes = await getAlertTimesUseCase(totalBackendFetcher);
 *   console.log(alertTimes); // [{ id: "...", name: "1 día antes", daysBefore: 1, ... }]
 * } catch (error) {
 *   console.error("Error al obtener opciones de alerta:", error);
 * }
 * ```
 *
 * @remarks
 * Este endpoint NO requiere autenticación. Puede ser llamado sin token.
 * Solo retorna las opciones que tienen `isActive: true`.
 */
export const getAlertTimesUseCase = async (
  fetcher: HttpAdapter
): Promise<AlertTime[]> => {
  try {
    const dto = await fetcher.get<GetAlertTimesResponseDTO>('/alerts/times');
    return mapGetAlertTimesDTOToEntities(dto);
  } catch (error: unknown) {
    if (axios.isCancel(error)) {
      throw new RequestCancelledError();
    }

    if (isAxiosHttpError(error) && error.response?.status === 401) {
      throw new AuthenticationError();
    }

    // Enviar error al endpoint de logging externo (fire-and-forget)
    logErrorToExternalService(
      error,
      'GetAlertTimesUseCase',
      'getAlertTimes',
      'Error al obtener opciones de tiempo de alerta [flat 8]'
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


