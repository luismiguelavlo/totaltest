/**
 * Internal Authentication Use Cases
 *
 * This module contains the business logic for internal user authentication operations.
 *
 * @module UseCases
 * @since 1.0.0
 */

import { LoginCredentials, AuthResponse } from '../../entities/user.entity';
import { AppError, AuthenticationError, RequestCancelledError, isAxiosHttpError } from '@/core/types/error.types';
import { HttpAdapter } from '@/config/http/http.adapter';
import { logAuthError, logErrorToExternalService } from '@/utils/error-logger';
import axios from 'axios';

/**
 * Validation result for form validation
 */
interface ValidationResult {
  isValid: boolean;
  errors: Record<string, string>;
}

/**
 * Validates login form credentials
 *
 * @param credentials - User login credentials to validate
 * @returns ValidationResult object with validation status and error messages
 */
export const validateLoginForm = (credentials: LoginCredentials): ValidationResult => {
  const errors: Record<string, string> = {};

  const email = (credentials.email ?? '').toLowerCase().trim();
  const password = credentials.password ?? '';

  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

  if (!email) {
    errors.email = 'El correo electrónico es requerido';
  } else if (!emailRegex.test(email)) {
    errors.email = 'Ingresa un correo electrónico válido';
  }

  if (!password) {
    errors.password = 'La contraseña es requerida'; // NOSONAR: S2068 - Falso positivo: mensaje de validación, no contraseña hardcodeada
  } else if (password.length < 6) {
    errors.password = 'La contraseña debe tener al menos 6 caracteres'; // NOSONAR: S2068 - Falso positivo: mensaje de validación, no contraseña hardcodeada
  }

  return { isValid: Object.keys(errors).length === 0, errors };
};

/**
 * Authenticates user and returns authentication response
 *
 * @param fetcher - HTTP adapter for making API requests
 * @param credentials - Validated user login credentials
 * @returns Promise that resolves to the authentication response
 * @throws {AppError} When authentication fails
 * @throws {AuthenticationError} When credentials are invalid (401)
 * @throws {RequestCancelledError} When the request is cancelled
 */
export const loginUser = async (fetcher: HttpAdapter, credentials: LoginCredentials): Promise<AuthResponse> => {
  try {
    const response = await fetcher.post<{ data: AuthResponse }>('/auth/login', { ...credentials });

    return response.data;
  } catch (error: unknown) {
    // Logging del error al endpoint externo (fire-and-forget)
    logAuthError(error, {
      component: 'loginUser',
      action: 'login',
      endpoint: '/auth/login',
      method: 'POST',
      authType: 'password',
      email: credentials.email || null,
    });

    if (axios.isCancel?.(error)) {
      throw new RequestCancelledError();
    }

    if (isAxiosHttpError(error) && error.response?.status === 401) {
      throw new AuthenticationError();
    }

    logErrorToExternalService(
      error,
      'LoginUser',
      'loginUser',
      'Error al iniciar sesión del usuario [flat 15]'
    )

    throw new AppError(
      isAxiosHttpError(error) ? error.response?.data?.message ?? 'Error desconocido' : 'Error desconocido',
      isAxiosHttpError(error) ? error.response?.status ?? 500 : 500
    );
  }
};
