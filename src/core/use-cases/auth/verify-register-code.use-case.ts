import { HttpAdapter } from '@/config/http/http.adapter';
import { RegistrationVerifyInput, UserProfile } from '@/core/entities/auth.entity';
import {
  AppError,
  AuthenticationError,
  ValidationError,
  RequestCancelledError,
  isAxiosHttpError,
} from '@/core/types/error.types';
import { VerifyResponseDTO, mapVerifyProfileDTOToEntity } from '@/infraestructure/mappers/auth.mappers';
import { getDocumentAcronym } from '@/helpers/validation-helpers';
import { logAuthError, logErrorToExternalService } from '@/utils/error-logger';
import axios from 'axios';

/**
 * Verifica el token de registro recibido por correo y retorna el perfil del usuario.
 *
 * @param fetcher - Adaptador HTTP inyectado (cumple con `HttpAdapter`).
 * @param input - Datos necesarios para verificar (incluye `token` y datos de registro). Se normaliza `documentType`.
 * @returns Perfil de usuario `UserProfile` mapeado desde el DTO de respuesta.
 * @throws Error - Cuando el servidor responde con error o existe un fallo de red.
 *
 * @example
 * ```ts
 * import { totalBackendFetcher } from "@/config/total_backend.adapter";
 * import { verifyRegisterCodeUseCase } from "@/core/use-cases/auth/verify-register-code.use-case";
 *
 * const profile = await verifyRegisterCodeUseCase(totalBackendFetcher, {
 *   email: "user@example.com",
 *   token: "225127",
 *   firstName: "Nombre",
 *   lastName: "Apellido",
 *   phoneNumber: "+573000000000",
 *   departmentId: 28,
 *   municipalityId: 1,
 *   documentType: "Cédula de ciudadanía (CC)",
 *   documentNumber: "1091679365",
 * });
 * ```
 */
// Helper: Obtener URL base del backend
const getBaseUrl = (fetcher: HttpAdapter): string => {
  const baseURL = fetcher.getBaseURL?.() ?? process.env.NEXT_PUBLIC_TOTAL_BACKEND_URL;
  if (!baseURL) {
    throw new Error('No se pudo obtener la URL base del backend');
  }
  return baseURL.replace(/\/$/, '');
};

// Helper: Construir URL de verificación
const buildVerifyUrl = (baseURL: string): string => {
  return `${baseURL}/auth/register/verify`;
};

// Helper: Construir body de la petición
const buildVerifyRequestBody = (input: RegistrationVerifyInput) => {
  return {
    email: input.email,
    token: input.token,
    firstName: input.firstName,
    lastName: input.lastName,
    phoneNumber: input.phoneNumber,
    departmentId: input.departmentId,
    municipalityId: input.municipalityId,
    documentType: getDocumentAcronym(input.documentType),
    documentNumber: input.documentNumber,
  };
};

// Helper: Obtener headers Set-Cookie
const getSetCookieHeaders = (response: Response): string[] => {
  try {
    if (typeof response.headers.getSetCookie === 'function') {
      return response.headers.getSetCookie();
    }

    const setCookieHeader = response.headers.get('set-cookie');
    if (setCookieHeader) {
      return Array.isArray(setCookieHeader) ? setCookieHeader : [setCookieHeader];
    }
  } catch {
    // Continuar si falla
  }
  return [];
};

// Helper: Extraer mensaje de error de datos
const extractErrorMessageFromData = (errorData: any): string | null => {
  if (typeof errorData === 'object' && errorData !== null && 'message' in errorData) {
    return (errorData as { message: string }).message;
  }
  return null;
};

// Helper: Crear error estructurado desde respuesta HTTP
const createFetchError = async (response: Response): Promise<never> => {
  const errorData = await response.json().catch(() => ({}));

  // Para errores 401, extraer mensaje con prioridad y preservar estructura
  if (response.status === 401) {
    const message =
      (Array.isArray(errorData?.errors) && errorData.errors.length > 0 ? errorData.errors[0] : null) ??
      errorData?.status?.message ??
      errorData?.message ??
      'No autorizado';

    const authError = new AuthenticationError(message, errorData);
    (authError as any).response = {
      status: response.status,
      data: errorData,
    };
    throw authError;
  }

  const message = extractErrorMessageFromData(errorData) ?? `HTTP ${response.status}`;

  const error = Object.assign(new Error(message), {
    response: {
      status: response.status,
      data: errorData,
    },
  });

  throw error;
};

// Helper: Extraer mensaje de error de Axios
const extractAxiosErrorMessage = (error: any): string => {
  logErrorToExternalService(
    error,
    'extractAxiosErrorMessage',
    'extractAxiosErrorMessage',
    'Error al extraer el mensaje de error de un error Axios [flat 24]'
  )
  return error.response?.data?.message ?? 'Error desconocido';
};

// Helper: Extraer código de estado de Axios
const extractAxiosErrorStatus = (error: any): number => {
  return error.response?.status ?? 500;
};

// Helper: Manejar error de validación
const handleValidationError = (error: any): never => {
  const backendErrors = error.response?.data?.errors;
  const message = error.response?.data?.message ?? error.response?.data?.status?.message ?? 'Error de validación';
  throw new ValidationError(message, backendErrors);
};

// Helper: Manejar errores estructurados del backend
const handleStructuredBackendError = (error: any): never => {
  const backendErrors = error.response?.data?.errors;
  const backendStatusMessage = error.response?.data?.status?.message;

  if (Array.isArray(backendErrors) && backendErrors.length > 0) {
    throw new ValidationError(backendErrors[0], backendErrors);
  }

  if (backendStatusMessage) {
    throw new AppError(backendStatusMessage, error.response?.status ?? 500);
  }

  throw new AppError(extractAxiosErrorMessage(error), extractAxiosErrorStatus(error));
};

// Helper: Manejar errores de Axios
const handleAxiosError = (error: any): never => {
  if (error.response?.status === 401) {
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

  if (error.response?.status === 400) {
    // handleValidationError siempre lanza un error, por lo que este código nunca se alcanza
    return handleValidationError(error);
  }

  // handleStructuredBackendError siempre lanza un error, por lo que este código nunca se alcanza
  return handleStructuredBackendError(error);
};

// Helper: Manejar errores generales
const handleGeneralError = (error: unknown): never => {
  if (axios.isCancel(error)) {
    throw new RequestCancelledError();
  }

  if (isAxiosHttpError(error)) {
    handleAxiosError(error);
  }

  const message = isAxiosHttpError(error) ? extractAxiosErrorMessage(error) : 'Error desconocido';
  const status = isAxiosHttpError(error) ? extractAxiosErrorStatus(error) : 500;
  throw new AppError(message, status);
};

// Helper: Realizar petición de verificación
const performVerifyRequest = async (
  url: string,
  body: ReturnType<typeof buildVerifyRequestBody>
): Promise<VerifyResponseDTO> => {
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
    body: JSON.stringify(body),
  });

  getSetCookieHeaders(response);

  if (!response.ok) {
    await createFetchError(response);
  }

  return await response.json();
};

export const verifyRegisterCodeUseCase = async (
  fetcher: HttpAdapter,
  input: RegistrationVerifyInput
): Promise<UserProfile> => {
  try {
    const baseURL = getBaseUrl(fetcher);
    const url = buildVerifyUrl(baseURL);
    const body = buildVerifyRequestBody(input);
    const dto = await performVerifyRequest(url, body);
    return mapVerifyProfileDTOToEntity(dto.profile);
  } catch (error: unknown) {
    // Logging del error al endpoint externo (fire-and-forget)
    // Intentar obtener la URL del endpoint, si falla usar valores por defecto
    let endpoint = 'Unknown';
    try {
      const baseURL = getBaseUrl(fetcher);
      endpoint = buildVerifyUrl(baseURL);
    } catch {
      // Si falla obtener la URL, usar 'Unknown' como fallback
    }

    logAuthError(error, {
      component: 'verifyRegisterCodeUseCase',
      action: 'verifyRegisterCode',
      endpoint,
      method: 'POST',
      authType: 'code',
      email: input.email || null,
    });

    // handleGeneralError siempre lanza un error, por lo que este código nunca se alcanza
    return handleGeneralError(error);
  }
};
