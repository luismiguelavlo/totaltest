import { VerifyCodeInput, UserProfile } from '@/core/entities/auth.entity';
import { HttpAdapter } from '@/config/http/http.adapter';
import {
  AppError,
  AuthenticationError,
  ValidationError,
  RequestCancelledError,
  isAxiosHttpError,
} from '@/core/types/error.types';
import { VerifyResponseDTO, mapVerifyProfileDTOToEntity } from '@/infraestructure/mappers/auth.mappers';
import { logAuthError, logErrorToExternalService } from '@/utils/error-logger';
import axios from 'axios';

/**
 * Caso de uso: Verificar el código de login enviado por correo.
 *
 * Realiza la validación del token recibido por el usuario contra el
 * endpoint `/auth/login/verify` y retorna el perfil autenticado.
 *
 * @remarks
 * Este caso de uso devuelve la entidad de dominio `UserProfile` ya mapeada
 * desde el DTO del backend mediante los mappers de infraestructura.
 */
// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Obtiene y valida la URL base del backend
 */
const getBaseUrl = (fetcher: HttpAdapter): string => {
  const baseURL = fetcher.getBaseURL?.() ?? process.env.NEXT_PUBLIC_TOTAL_BACKEND_URL;
  if (!baseURL) {
    throw new Error('No se pudo obtener la URL base del backend');
  }
  return baseURL.replace(/\/$/, '');
};

/**
 * Construye la URL completa de verificación
 */
const buildVerifyUrl = (baseURL: string): string => {
  return `${baseURL}/auth/login/verify`;
};

/**
 * Construye el body de la petición
 */
const buildVerifyRequestBody = (input: VerifyCodeInput): string => {
  return JSON.stringify({
    email: input.email,
    token: input.code,
  });
};

/**
 * Extrae mensaje de error de los datos de respuesta
 */
const extractErrorMessageFromData = (errorData: any): string => {
  return (
    (typeof errorData === 'object' && errorData !== null && 'message' in errorData
      ? (errorData as { message: string }).message
      : null) ?? ''
  );
};

/**
 * Crea un error estructurado compatible con isAxiosHttpError
 */
const createFetchError = async (response: Response): Promise<never> => {
  const errorData = await response.json().catch(() => ({}));
  const errorMessage = extractErrorMessageFromData(errorData) ?? `HTTP ${response.status}`;

  const error = Object.assign(new Error(errorMessage), {
    response: {
      status: response.status,
      data: errorData,
    },
  });
  throw error;
};

/**
 * Extrae el mensaje de error de un error Axios
 */
const extractAxiosErrorMessage = (error: any): string => {
  logErrorToExternalService(
    error,
    'extractAxiosErrorMessage',
    'extractAxiosErrorMessage',
    'Error al extraer el mensaje de error de un error Axios [flat 23]'
  )
  return error.response?.data?.message ?? error.response?.data?.status?.message ?? 'Error desconocido';
};

/**
 * Extrae el status de error de un error Axios
 */
const extractAxiosErrorStatus = (error: any): number => {
  return error.response?.status ?? 500;
};

/**
 * Maneja errores de validación (status 400)
 */
const handleValidationError = (error: any): never => {
  const backendErrors = error.response?.data?.errors;
  const message = extractAxiosErrorMessage(error) ?? 'Error de validación';
  throw new ValidationError(message, backendErrors);
};

/**
 * Maneja errores estructurados del backend
 */
const handleStructuredBackendError = (error: any): never => {
  const backendErrors = error.response?.data?.errors;
  const backendStatusMessage = error.response?.data?.status?.message;

  if (Array.isArray(backendErrors) && backendErrors.length > 0) {
    throw new ValidationError(backendErrors[0], backendErrors);
  }

  if (backendStatusMessage) {
    throw new AppError(backendStatusMessage, extractAxiosErrorStatus(error));
  }

  throw new AppError(extractAxiosErrorMessage(error), extractAxiosErrorStatus(error));
};

/**
 * Maneja errores de Axios
 */
const handleAxiosError = (error: any): never => {
  const status = error.response?.status;

  if (status === 401) {
    // Para errores 401, extraer mensaje con prioridad:
    // 1. errors[0] (mensaje más específico del backend)
    // 2. status.message (mensaje del status)
    // 3. message (mensaje directo)
    // 4. Default: 'No autorizado'
    const responseData = error.response?.data;
    const message =
      (Array.isArray(responseData?.errors) && responseData.errors.length > 0 ? responseData.errors[0] : null) ??
      responseData?.status?.message ??
      responseData?.message ??
      'No autorizado';

    // Preservar la estructura original del error para que los hooks puedan acceder
    // a response.data.errors y response.data.status.message
    const authError = new AuthenticationError(message, responseData);

    // Agregar la estructura response para compatibilidad con código existente
    // que accede a error.response.data
    (authError as any).response = error.response;

    throw authError;
  }

  if (status === 400) {
    return handleValidationError(error);
  }

  // Si no es 400 ni 401, manejar como error estructurado del backend
  return handleStructuredBackendError(error);
};

/**
 * Maneja errores generales
 */
const handleGeneralError = (error: unknown): never => {
  if (axios.isCancel(error)) {
    throw new RequestCancelledError();
  }

  if (isAxiosHttpError(error)) {
    handleAxiosError(error);
  }

  // Manejar errores estructurados lanzados manualmente
  if (typeof error === 'object' && error !== null && 'status' in error) {
    const status = (error as { status: number }).status;
    if (status === 401) {
      // Preservar estructura original si está disponible
      const responseData = (error as { response?: { data?: any } }).response?.data;
      const message =
        (Array.isArray(responseData?.errors) && responseData.errors.length > 0 ? responseData.errors[0] : null) ??
        responseData?.status?.message ??
        responseData?.message ??
        'No autorizado';
      throw new AuthenticationError(message, responseData);
    }
    const message =
      (error as { response?: { data?: { message?: string } } }).response?.data?.message ?? 'Error desconocido';
    throw new AppError(message, status);
  }

  // Manejar Error genérico
  if (error instanceof Error) {
    throw new AppError(error.message, 500);
  }

  // Error desconocido
  throw new AppError('Error desconocido', 500);
};

/**
 * Realiza la petición de verificación
 */
const performVerifyRequest = async (fetcher: HttpAdapter, input: VerifyCodeInput): Promise<UserProfile> => {
  const baseURL = getBaseUrl(fetcher);
  const url = buildVerifyUrl(baseURL);
  const body = buildVerifyRequestBody(input);

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include', // ⚠️ CRÍTICO: Permite que las cookies se establezcan
    body,
  });

  if (!response.ok) {
    await createFetchError(response);
  }

  const dto: VerifyResponseDTO = await response.json();
  return mapVerifyProfileDTOToEntity(dto.profile);
};

// ============================================================================
// MAIN USE CASE
// ============================================================================

/**
 * Verifica el código (token) de login para el email dado y retorna el perfil.
 *
 * Recibe el `fetcher` como dependencia (patrón get-token/search-validity) y
 * mapea la respuesta DTO a entidad de dominio.
 *
 * @param fetcher - Adapter HTTP central (e.g. `totalBackendFetcher`).
 * @param input - `{ email, code }` donde `code` es el token recibido por correo.
 * @returns `UserProfile` cuando la verificación es exitosa.
 */
export const verifyLoginCodeUseCase = async (fetcher: HttpAdapter, input: VerifyCodeInput): Promise<UserProfile> => {
  try {
    // ⚠️ IMPORTANTE: Para establecer cookies HttpOnly, necesitamos usar fetch directamente
    // Axios no puede establecer cookies automáticamente cuando el dominio del backend es diferente
    return await performVerifyRequest(fetcher, input);
  } catch (error: unknown) {
    // Logging del error al endpoint externo (fire-and-forget)
    const baseURL = getBaseUrl(fetcher);
    const url = buildVerifyUrl(baseURL);
    logAuthError(error, {
      component: 'verifyLoginCodeUseCase',
      action: 'verifyLoginCode',
      endpoint: url,
      method: 'POST',
      authType: 'code',
      email: input.email || null,
    });

    return handleGeneralError(error);
  }
};
