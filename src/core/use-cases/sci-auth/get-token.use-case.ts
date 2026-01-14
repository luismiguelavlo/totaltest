/**
 * Get Token Use Case (SCI Authentication)
 *
 * This use case handles the business logic for authenticating with the SCI system
 * and obtaining access tokens for payment operations.
 *
 * @module UseCases
 * @author Luis Miguel Avendaño
 * @since 1.0.0
 */

import { AuthSCIResponse } from '@/infraestructure/interfaces/auth-sci-response.interface';
import { AppError, AuthenticationError, RequestCancelledError, isAxiosHttpError } from '@/core/types/error.types';
import { HttpAdapter } from '@/config/http/http.adapter';
import axios from 'axios';
import { logErrorToExternalService } from '@/utils/error-logger';

/**
 * Authentication credentials for SCI token generation
 */
interface SCIAuthenticationCredentials {
  Username: string;
  Password: string;
}

/**
 * Authenticates with SCI system and obtains access token
 *
 * @param fetcher - HTTP adapter for making API requests
 * @param credentials - SCI authentication credentials
 * @returns Promise that resolves to the authentication token
 * @throws {AppError} When authentication fails
 * @throws {AuthenticationError} When credentials are invalid (401)
 * @throws {RequestCancelledError} When the request is cancelled
 */
export const getTokenUseCase = async (
  fetcher: HttpAdapter,
  { Password, Username }: SCIAuthenticationCredentials
): Promise<string> => {
  try {
    const data = {
      Username,
      Password,
    };

    const headers = {
      'Content-Type': 'application/x-www-form-urlencoded',
    };

    const response = await fetcher.post<AuthSCIResponse>('/Autenticacion', data, {
      headers,
    });

    return response.token;
  } catch (error: unknown) {
    if (axios.isCancel(error)) {
      throw new RequestCancelledError();
    }

    if (isAxiosHttpError(error) && error.response?.status === 401) {
      throw new AuthenticationError();
    }

    logErrorToExternalService(
      error,
      'getTokenUseCase',
      'getToken',
      'Error al obtener el token de autenticación [flat 34]'
    );

    throw new AppError(
      isAxiosHttpError(error) ? error.response?.data?.message ?? 'Error desconocido' : 'Error desconocido',
      isAxiosHttpError(error) ? error.response?.status ?? 500 : 500
    );
  }
};
