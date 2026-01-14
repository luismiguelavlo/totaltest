import { HttpAdapter } from '@/config/http/http.adapter';
import { AppError, AuthenticationError, RequestCancelledError, isAxiosHttpError } from '@/core/types/error.types';
import { logErrorToExternalService } from '@/utils/error-logger';
import axios from 'axios';

/**
 * Realiza el logout en el backend invalidando la cookie de sesión.
 *
 * @param fetcher - Adaptador HTTP inyectado (implementa `HttpAdapter`).
 * @returns Promesa que se resuelve cuando el backend confirma el cierre de sesión.
 * @throws Error - Si el backend responde con error o hay fallo de red.
 *
 * @remarks
 * Esta operación ejecuta un POST a `/auth/logout`. El servidor debe expirar la cookie httpOnly (`access_token`).
 * En el cliente, posteriormente se recomienda limpiar cualquier estado efímero relacionado a la sesión.
 *
 * @example
 * ```ts
 * import { totalBackendFetcher } from "@/config/total_backend.adapter";
 * import { logoutUseCase } from "@/core/use-cases/auth/logout.use-case";
 * 
 * await logoutUseCase(totalBackendFetcher);
 * // Redirigir a login y limpiar estados locales si aplica
 * ```
 */
export const logoutUseCase = async (fetcher: HttpAdapter): Promise<void> => {
  try {
    const endpoint = `/auth/logout`;
    await fetcher.post(endpoint, {});
  } catch (error: unknown) {
    if (axios.isCancel(error)) {
      throw new RequestCancelledError();
    }

    if (isAxiosHttpError(error) && error.response?.status === 401) {
      throw new AuthenticationError();
    }

    logErrorToExternalService(
      error,
      'LogoutUseCase',
      'logout',
      'Error al cerrar sesión del usuario [flat 16]'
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


