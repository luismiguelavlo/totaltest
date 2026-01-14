/**
 * Caso de uso: Login en la API de IA
 *
 * Este caso de uso autentica al usuario en la API de IA
 * y retorna el token JWT necesario para las siguientes peticiones.
 *
 * @module UseCases
 * @since 1.0.0
 */

import { HttpAdapter } from '@/config/http/http.adapter';
import { AILoginInput, AILoginResponse } from '@/core/entities/ai-auth.entity';
import { AppError, AuthenticationError, RequestCancelledError, isAxiosHttpError } from '@/core/types/error.types';
import { AILoginResponseDTO } from '@/infraestructure/interfaces/ai-auth-response.interface';
import { mapAILoginResponseDTOToEntity } from '@/infraestructure/mappers/ai-auth.mappers';
import axios from 'axios';
import { logErrorToExternalService } from '@/utils/error-logger';

/**
 * Autentica al usuario en la API de IA y obtiene el token JWT
 *
 * Realiza una petición POST al endpoint `/api/auth/login` con las credenciales
 * del usuario y retorna el token de autenticación.
 *
 * @param fetcher - Adapter HTTP inyectado (cumple con `HttpAdapter`)
 * @param input - Credenciales de login (username y password)
 * @returns Entidad `AILoginResponse` con el token de autenticación
 * @throws {Error} Cuando las credenciales son inválidas o se produce un error de red
 *
 * @example
 * ```typescript
 * import { totalAIFetcher } from "@/config/total-ai.adapter";
 * import { aiLoginUseCase } from "@/core/use-cases/ai-chat/ai-login.use-case";
 *
 * try {
 *   const response = await aiLoginUseCase(totalAIFetcher, {
 *     username: "johndoe",
 *     password: "SecurePass123!"
 *   });
 *   console.log(response.access_token); // Token JWT
 * } catch (error) {
 *   console.error("Error al autenticar:", error);
 * }
 * ```
 *
 * @remarks
 * Este caso de uso NO requiere autenticación previa. Es el primer paso
 * para obtener el token que se usará en las siguientes peticiones.
 *
 * El token retornado debe almacenarse usando `aiTokenManager.setToken()`
 * para que el adapter pueda usarlo automáticamente.
 */
export const aiLoginUseCase = async (fetcher: HttpAdapter, input: AILoginInput): Promise<AILoginResponse> => {
  try {
    // Usar el fetcher directamente - el adapter usa URL directa tanto en cliente como servidor
    const requestBody = {
      username: input.username,
      password: input.password,
    };

    const dto: AILoginResponseDTO = await fetcher.post<AILoginResponseDTO>(
      '/iachat/auth/login',
      requestBody as unknown as Record<string, unknown>,
      {
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );

    const entity = mapAILoginResponseDTOToEntity(dto);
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
      'AILoginUseCase',
      'login',
      'Error al autenticar en la API de IA [flat 3]'
    );

    throw new AppError(
      isAxiosHttpError(error) ? error.response?.data?.message ?? 'Error desconocido' : 'Error desconocido',
      isAxiosHttpError(error) ? error.response?.status ?? 500 : 500
    );
  }
};
