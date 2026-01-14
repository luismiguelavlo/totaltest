import { HttpAdapter } from '@/config/http/http.adapter';
import { DeleteAccountInput, DeleteAccountResult } from '@/core/entities/auth.entity';
import { AppError, AuthenticationError, RequestCancelledError, isAxiosHttpError } from '@/core/types/error.types';
import { DeleteAccountRequestDTO, DeleteAccountResponseDTO } from '@/infraestructure/interfaces/auth-profile-response.interface';
import { logErrorToExternalService } from '@/utils/error-logger';
import axios from 'axios';

/**
 * Caso de uso para eliminar la cuenta del usuario actual (soft delete).
 *
 * Realiza una petición DELETE al endpoint `/auth/account` para eliminar
 * la cuenta del usuario. Requiere un reasonId (UUID de la razón de eliminación)
 * y opcionalmente un comentario o sugerencia.
 *
 * El usuario es automáticamente deslogueado después de la eliminación.
 * Las cookies de autenticación son limpiadas por el backend.
 *
 * @param fetcher - Adaptador HTTP para realizar peticiones
 * @param input - Datos de eliminación (reasonId y opcionalmente comment)
 * @returns Promise que resuelve con el mensaje de éxito
 * @throws Error si la petición falla, el reasonId es inválido, o la cuenta ya fue eliminada
 *
 * @example
 * ```typescript
 * const result = await deleteAccountUseCase(totalBackendFetcher, {
 *   reasonId: "550e8400-e29b-41d4-a716-446655440000",
 *   comment: "No uso la aplicación con frecuencia"
 * });
 * console.log(result.message); // "Account deleted successfully"
 * ```
 */
export const deleteAccountUseCase = async (
  fetcher: HttpAdapter,
  input: DeleteAccountInput
): Promise<DeleteAccountResult> => {
  try {
    const body: DeleteAccountRequestDTO = {
      reasonId: input.reasonId,
      ...(input.comment && { comment: input.comment }),
    };

    // Axios permite pasar body en DELETE usando la opción 'data'
    const dto = await fetcher.delete<DeleteAccountResponseDTO>(
      `/auth/account`,
      {
        data: body,
        withCredentials: true,
      } as Record<string, unknown>
    );

    return {
      message: dto.message,
    };
  } catch (error: unknown) {
    if (axios.isCancel(error)) {
      throw new RequestCancelledError();
    }

    if (isAxiosHttpError(error) && error.response?.status === 401) {
      throw new AuthenticationError();
    }

    logErrorToExternalService(
      error,
      'DeleteAccountUseCase',
      'deleteAccount',
      'Error al eliminar la cuenta del usuario [flat 12]'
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

