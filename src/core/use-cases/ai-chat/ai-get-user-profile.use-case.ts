/**
 * Caso de uso: Obtener perfil de usuario de la API de IA
 *
 * Este caso de uso obtiene el perfil del usuario autenticado
 * en la API de IA usando el token JWT.
 *
 * @module UseCases
 * @since 1.0.0
 */

import { HttpAdapter } from '@/config/http/http.adapter';
import { AIUserProfile } from '@/core/entities/ai-auth.entity';
import { AppError, AuthenticationError, RequestCancelledError, isAxiosHttpError } from '@/core/types/error.types';
import { AIUserProfileResponseDTO } from '@/infraestructure/interfaces/ai-auth-response.interface';
import { mapAIUserProfileDTOToEntity } from '@/infraestructure/mappers/ai-auth.mappers';
import { logErrorToExternalService } from '@/utils/error-logger';
import axios from 'axios';

/**
 * Obtiene el perfil del usuario autenticado en la API de IA
 *
 * Realiza una petición GET al endpoint `/api/auth/me` para obtener
 * la información del perfil del usuario autenticado.
 *
 * @param fetcher - Adapter HTTP inyectado (cumple con `HttpAdapter`)
 * @returns Entidad `AIUserProfile` con la información del usuario
 * @throws {Error} Cuando el token es inválido, expirado o se produce un error de red
 *
 * @example
 * ```typescript
 * import { totalAIFetcher } from "@/config/total-ai.adapter";
 * import { aiGetUserProfileUseCase } from "@/core/use-cases/ai-chat/ai-get-user-profile.use-case";
 *
 * try {
 *   const profile = await aiGetUserProfileUseCase(totalAIFetcher);
 *   console.log(profile.username); // Nombre de usuario
 *   console.log(profile.user_id); // ID del usuario
 * } catch (error) {
 *   console.error("Error al obtener perfil:", error);
 * }
 * ```
 *
 * @remarks
 * Este caso de uso requiere autenticación. El token JWT debe estar
 * incluido en el header Authorization de la petición HTTP.
 *
 * El adapter `totalAIFetcher` agrega automáticamente el token si está
 * disponible en `aiTokenManager`.
 */
export const aiGetUserProfileUseCase = async (fetcher: HttpAdapter): Promise<AIUserProfile> => {
  try {
    // Usar el fetcher directamente - el adapter usa URL directa tanto en cliente como servidor
    // El adapter agrega automáticamente el token JWT.
    const dto: AIUserProfileResponseDTO = await fetcher.get<AIUserProfileResponseDTO>('/api/auth/me');

    // Mapear el DTO a entidad de dominio
    const entity = mapAIUserProfileDTOToEntity(dto);

    return entity;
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
      'AIGetUserProfileUseCase',
      'getUserProfile',
      'Error al obtener perfil de usuario de la API de IA [flat 2]'
    );

    throw new AppError(
      isAxiosHttpError(error) ? error.response?.data?.message ?? 'Error desconocido' : 'Error desconocido',
      isAxiosHttpError(error) ? error.response?.status ?? 500 : 500
    );
  }
};
