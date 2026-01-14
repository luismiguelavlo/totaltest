import { HttpAdapter } from '@/config/http/http.adapter';
import { DeletionReason } from '@/core/entities/auth.entity';
import { AppError, AuthenticationError, RequestCancelledError, isAxiosHttpError } from '@/core/types/error.types';
import { DeletionReasonsResponseDTO } from '@/infraestructure/interfaces/auth-profile-response.interface';
import { mapDeletionReasonsResponseDTOToEntities } from '@/infraestructure/mappers/auth.mappers';
import axios from 'axios';
import { logErrorToExternalService } from '@/utils/error-logger';

/**
 * Caso de uso para obtener todas las razones activas de eliminación de cuenta.
 *
 * Realiza una petición GET al endpoint `/auth/deletion-reasons` para obtener
 * todas las razones activas disponibles que el usuario puede seleccionar
 * cuando desea eliminar su cuenta.
 *
 * @param fetcher - Adaptador HTTP para realizar peticiones
 * @returns Promise que resuelve con un array de razones de eliminación
 * @throws Error si la petición falla
 *
 * @example
 * ```typescript
 * const reasons = await getDeletionReasonsUseCase(totalBackendFetcher);
 * console.log(reasons.length); // 8
 * console.log(reasons[0].reason); // "No uso la aplicación con frecuencia"
 * ```
 */
export const getDeletionReasonsUseCase = async (
  fetcher: HttpAdapter
): Promise<DeletionReason[]> => {
  try {
    const dto = await fetcher.get<DeletionReasonsResponseDTO>(`/auth/deletion-reasons`, { withCredentials: true });
    const mappedReasons = mapDeletionReasonsResponseDTOToEntities(dto);
    return mappedReasons;
  } catch (error: unknown) {
    if (axios.isCancel(error)) {
      throw new RequestCancelledError();
    }

    if (isAxiosHttpError(error) && error.response?.status === 401) {
      throw new AuthenticationError();
    }

    logErrorToExternalService(
      error,
      'GetDeletionReasonsUseCase',
      'getDeletionReasons',
      'Error al obtener las razones de eliminación [flat 13]'
    )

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

