/**
 * Caso de uso: Eliminar configuraciones de alerta masivamente
 *
 * Este caso de uso elimina TODAS las configuraciones de alerta de un tipo específico
 * (vehicles o immovables) para el usuario autenticado.
 *
 * @module UseCases
 * @public
 */

import { HttpAdapter } from '@/config/http/http.adapter';
import { AppError, AuthenticationError, RequestCancelledError, isAxiosHttpError } from '@/core/types/error.types';
import { DeleteBulkAlertConfigurationResponseDTO } from '@/infraestructure/interfaces/alert-response.interface';
import axios from 'axios';
import { logErrorToExternalService } from '@/utils/error-logger';

/**
 * Resultado de eliminación masiva de alertas
 */
export interface DeleteBulkAlertConfigurationResult {
  count: number;
  type: "vehicles" | "immovables";
}

/**
 * Elimina TODAS las configuraciones de alerta de un tipo específico
 *
 * Realiza una petición DELETE al endpoint `/api/alerts/configurations` para
 * eliminar todas las configuraciones de alerta del tipo especificado para el usuario autenticado.
 *
 * ⚠️ WARNING: Esta operación elimina permanentemente todas las configuraciones del tipo.
 * Esta acción no se puede deshacer.
 *
 * @param fetcher - Adapter HTTP inyectado (cumple con `HttpAdapter`)
 * @param type - Tipo de configuraciones a eliminar: "vehicles" o "immovables"
 * @returns Resultado con count y type de configuraciones eliminadas
 * @throws {Error} Cuando la petición falla o el tipo es inválido
 *
 * @example
 * ```typescript
 * import { totalBackendFetcher } from '@/config/total_backend.adapter';
 * import { deleteBulkAlertConfigurationUseCase } from '@/core/use-cases/alerts/delete-bulk-alert-configuration.use-case';
 *
 * try {
 *   const result = await deleteBulkAlertConfigurationUseCase(
 *     totalBackendFetcher,
 *     "vehicles"
 *   );
 *   console.log(`Se eliminaron ${result.count} configuraciones de tipo ${result.type}`);
 * } catch (error) {
 *   console.error("Error al eliminar configuraciones:", error);
 * }
 * ```
 *
 * @remarks
 * Este endpoint requiere autenticación.
 * Elimina permanentemente todas las configuraciones del tipo especificado.
 * Retorna count: 0 si no se encontraron configuraciones para eliminar.
 */
export const deleteBulkAlertConfigurationUseCase = async (
  fetcher: HttpAdapter,
  type: "vehicles" | "immovables"
): Promise<DeleteBulkAlertConfigurationResult> => {
  try {
    const queryParams = { type };

    const dto = await fetcher.delete<DeleteBulkAlertConfigurationResponseDTO>(
      '/alerts/configurations',
      { params: queryParams } as unknown as Record<string, unknown>
    );

    return {
      count: dto.data.count,
      type: dto.data.type,
    };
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
      'DeleteBulkAlertConfigurationUseCase',
      'deleteBulkAlertConfiguration',
      'Error al eliminar configuraciones de alerta masivamente [flat 7]'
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

