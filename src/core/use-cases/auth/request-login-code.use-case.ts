import { SendCodeInput } from '@/core/entities/auth.entity';
import { HttpAdapter } from '@/config/http/http.adapter';
import {
  AppError,
  AuthenticationError,
  RequestCancelledError,
  NotFoundError,
  isAxiosHttpError,
} from '@/core/types/error.types';
import { logAuthError, logErrorToExternalService } from '@/utils/error-logger';
import axios from 'axios';

/**
 * Helper: Extrae el mensaje de error de la respuesta HTTP con prioridad
 * 1. errors[0] (mensaje más específico del backend)
 * 2. status.message (mensaje del status)
 * 3. message (mensaje directo)
 * 4. defaultMessage (mensaje por defecto)
 */
const extractErrorMessage = (responseData: any, defaultMessage: string): string => {
  if (responseData && Array.isArray(responseData.errors) && responseData.errors.length > 0) {
    return responseData.errors[0];
  }

  return responseData?.status?.message ?? responseData?.message ?? defaultMessage;
};

/**
 * Helper: Maneja errores 404 creando un NotFoundError con la estructura completa
 */
const handleNotFoundError = (error: any): NotFoundError => {
  const responseData = error.response?.data;
  const message = extractErrorMessage(responseData, 'Recurso no encontrado');
  const notFoundError = new NotFoundError(message, responseData);

  // Agregar la estructura response para compatibilidad con código existente
  (notFoundError as any).response = error.response;

  return notFoundError;
};

/**
 * Helper: Maneja errores HTTP genéricos (500, etc.)
 */
const handleGenericHttpError = (error: any): AppError => {
  logErrorToExternalService(
    error,
    'handleGenericHttpError',
    'handleGenericHttpError',
    'Error al manejar errores HTTP genéricos [flat 18]'
  )
  const responseData = error.response?.data;
  const status = error.response?.status ?? 500;
  const message = extractErrorMessage(responseData, 'Error desconocido');
  const appError = new AppError(message, status);

  // Preservar la estructura original del error para compatibilidad
  (appError as any).responseData = responseData;
  (appError as any).response = error.response;

  return appError;
};

/**
 * Caso de uso: Solicitar envío de código de verificación al correo.
 *
 * Encapsula la interacción con el repositorio de autenticación para
 * realizar la petición POST al endpoint `/auth/login/email`.
 *
 * @remarks
 * Este caso de uso no retorna datos (solo `void`). Se espera que la capa
 * superior (hook o UI) gestione los mensajes de feedback al usuario.
 */
/**
 * Ejecuta el envío del código al correo electrónico indicado.
 *
 * Sigue el patrón de get-token/search-validity: recibe el `fetcher` como dependencia
 * y realiza la llamada HTTP delegando la infraestructura en el adapter.
 *
 * @param fetcher - Adapter HTTP central (e.g. `totalBackendFetcher`).
 * @param input - Objeto con el correo de destino `{ email: string }`.
 * @returns Promesa que se resuelve cuando el backend confirma el envío.
 *
 * @example
 * ```ts
 * await requestLoginCodeUseCase(totalBackendFetcher, { email: "user@example.com" });
 * ```
 */
export const requestLoginCodeUseCase = async (fetcher: HttpAdapter, input: SendCodeInput): Promise<void> => {
  try {
    await fetcher.post(`/auth/login/email`, { email: input.email });
  } catch (error: unknown) {
    // Logging del error al endpoint externo (fire-and-forget)
    logAuthError(error, {
      component: 'requestLoginCodeUseCase',
      action: 'requestLoginCode',
      endpoint: '/auth/login/email',
      method: 'POST',
      authType: 'code',
      email: input.email || null,
    });

    // Manejar cancelación de request
    if (axios.isCancel(error)) {
      throw new RequestCancelledError();
    }

    // Manejar errores HTTP específicos
    if (isAxiosHttpError(error)) {
      const status = error.response?.status;

      if (status === 401) {
        throw new AuthenticationError();
      }

      if (status === 404) {
        throw handleNotFoundError(error);
      }

      // Manejar otros errores HTTP (500, etc.)
      throw handleGenericHttpError(error);
    }

    // Error desconocido (no es HTTP ni cancelación)
    throw new AppError('Error desconocido', 500);
  }
};
