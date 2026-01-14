import { HttpAdapter } from '@/config/http/http.adapter';
import { UserProfile } from '@/core/entities/auth.entity';
import { AppError, AuthenticationError, RequestCancelledError, isAxiosHttpError } from '@/core/types/error.types';
import { GetUserProfileResponseDTO } from '@/infraestructure/interfaces/auth-profile-response.interface';
import { mapGetUserProfileDTOToEntity } from '@/infraestructure/mappers/auth.mappers';
import axios from 'axios';
import { logErrorToExternalService } from '@/utils/error-logger';

/**
 * Caso de uso para obtener el perfil completo del usuario autenticado.
 *
 * Realiza una petición GET al endpoint `/auth/me` para obtener toda la información
 * del perfil del usuario, incluyendo nombre, apellido, teléfono, departamento, municipio,
 * tipo de documento y número de documento.
 *
 * @param fetcher - Adaptador HTTP para realizar peticiones
 * @returns Promise que resuelve con el perfil completo del usuario
 * @throws Error si la petición falla o el usuario no está autenticado
 *
 * @example
 * ```typescript
 * const profile = await getUserProfileUseCase(totalBackendFetcher);
 * console.log(profile.fullName); // "John Doe"
 * console.log(profile.phoneNumber); // "+573001234567"
 * ```
 */
export const getUserProfileUseCase = async (fetcher: HttpAdapter): Promise<UserProfile> => {
  try {
    const dto = await fetcher.get<GetUserProfileResponseDTO>(`/auth/me`, { withCredentials: true });
    const mappedProfile = mapGetUserProfileDTOToEntity(dto);
    return mappedProfile;
  } catch (error: unknown) {
    if (axios.isCancel(error)) {
      throw new RequestCancelledError();
    }

    if (isAxiosHttpError(error) && error.response?.status === 401) {
      throw new AuthenticationError();
    }

    logErrorToExternalService(
      error,
      'GetUserProfileUseCase',
      'getUserProfile',
      'Error al obtener el perfil del usuario [flat 14]'
    )

    throw new AppError(
      isAxiosHttpError(error) ? error.response?.data?.message ?? 'Error desconocido' : 'Error desconocido',
      isAxiosHttpError(error) ? error.response?.status ?? 500 : 500
    );
  }
};
