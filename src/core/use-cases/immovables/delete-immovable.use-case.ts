import { HttpAdapter } from '@/config/http/http.adapter';
import { AppError, AuthenticationError, RequestCancelledError, isAxiosHttpError } from '@/core/types/error.types';
import { DeleteImmovableResponseDTO } from '@/infraestructure/interfaces/immovables-response.interface';
import { logErrorToExternalService } from '@/utils/error-logger';
import axios from 'axios';

/**
 * Caso de uso para eliminar un inmueble por ID
 *
 * @param fetcher - Adaptador HTTP para realizar peticiones
 * @param id - ID del inmueble a eliminar
 * @returns true si fue eliminado
 */
export const deleteImmovableUseCase = async (
  fetcher: HttpAdapter,
  id: string
): Promise<boolean> => {
  try {
    const dto = await fetcher.delete<DeleteImmovableResponseDTO>(`/immovables/${id}`);
    return (dto?.status?.code ?? 200) >= 200 && (dto?.status?.code ?? 200) < 300;
  } catch (error: unknown) {
    if (axios.isCancel(error)) {
      throw new RequestCancelledError();
    }

    if (isAxiosHttpError(error) && error.response?.status === 401) {
      throw new AuthenticationError();
    }

    logErrorToExternalService(
      error,
      'deleteImmovableUseCase',
      'deleteImmovable',
      'Error al eliminar el inmueble [flat 27]'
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


