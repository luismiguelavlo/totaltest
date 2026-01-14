import { HttpAdapter } from '@/config/http/http.adapter';
import { OAuthRegistrationInput, OAuthRegistrationResult } from '@/core/entities/auth.entity';
import { AppError, AuthenticationError, ValidationError, RequestCancelledError, isAxiosHttpError } from '@/core/types/error.types';
import { OAuthRegistrationResponseDTO, OAuthRegistrationRequestDTO } from '@/infraestructure/interfaces/oauth-registration-response.interface';
import { mapOAuthRegistrationDTOToEntity } from '@/infraestructure/mappers/auth.mappers';
import { getDocumentAcronym } from '@/helpers/validation-helpers';
import { logAuthError, logErrorToExternalService } from '@/utils/error-logger';
import axios from 'axios';

// ===== FUNCIONES AUXILIARES =====

/**
 * Valida que el platform sea válido
 */
const validatePlatform = (platform: string): void => {
  if (!['google', 'facebook', 'apple'].includes(platform)) {
    throw new Error(`Platform inválido: ${platform}. Debe ser 'google', 'facebook' o 'apple'`);
  }
};

/**
 * Construye el cuerpo de la petición para el registro OAuth
 * 
 * ✨ ACTUALIZADO: Ahora incluye firstName y lastName si están disponibles
 * para preservar nombres completos con múltiples palabras.
 */
const buildOAuthRequestBody = (input: OAuthRegistrationInput): OAuthRegistrationRequestDTO => {
  const documentTypeAcronym = getDocumentAcronym(input.documentType);

  const requestBody: OAuthRegistrationRequestDTO = {
    fullName: input.fullName,
    phoneNumber: input.phoneNumber,
    departmentId: input.departmentId,
    municipalityId: input.municipalityId,
    documentType: documentTypeAcronym,
    documentNumber: input.documentNumber,
    acceptedPolicies: input.acceptedPolicies,
    email: input.email, // ✨ Este es el email que se enviará al backend
    authUserId: input.authUserId,
  };

  // ✨ NUEVO: Agregar firstName y lastName si están disponibles
  // Esto permite al backend preservar nombres completos con múltiples palabras
  if (input.firstName) {
    requestBody.firstName = input.firstName.trim();
  }

  if (input.lastName) {
    requestBody.lastName = input.lastName.trim();
  }

  return requestBody;
};

/**
 * Obtiene el endpoint correcto para la plataforma OAuth
 */
const getOAuthEndpoint = (platform: 'google' | 'facebook' | 'apple'): string => {
  const expectedEndpoints = {
    google: '/auth/register/oauth/provider/google',
    facebook: '/auth/register/oauth/provider/facebook',
    apple: '/auth/register/oauth/provider/apple',
  };

  return expectedEndpoints[platform];
};

/**
 * Extrae el mensaje de error de validación del errorData
 */
const extractValidationErrorMessage = (errorData: any): string => {
  if (Array.isArray(errorData.errors) && errorData.errors.length > 0) {
    return errorData.errors[0];
  }
  return errorData.message ?? errorData.status?.message ?? 'Error de validación';
};

/**
 * Extrae el mensaje de error genérico del errorData
 */
const extractGenericErrorMessage = (errorData: any): string => {
  logErrorToExternalService(
    errorData,
    'extractGenericErrorMessage',
    'extractGenericErrorMessage',
    'Error al extraer el mensaje de error genérico [flat 17]'
  )
  if (Array.isArray(errorData.errors) && errorData.errors.length > 0) {
    return errorData.errors[0];
  }
  return errorData.message ?? errorData.status?.message ?? 'Error desconocido';
};

/**
 * Maneja errores HTTP específicos (401, 400)
 */
const handleHttpErrors = (error: unknown): void => {
  if (isAxiosHttpError(error) && error.response?.status === 401) {
    throw new AuthenticationError();
  }

  if (isAxiosHttpError(error) && error.response?.status === 400) {
    const errorData = error.response.data;
    if (errorData) {
      const validationErrors = errorData.errors;
      const message = extractValidationErrorMessage(errorData);
      throw new ValidationError(message, validationErrors);
    }
    throw new ValidationError('Error de validación');
  }
};

/**
 * Maneja errores genéricos y construye un AppError
 */
const handleGenericError = (error: unknown): never => {
  if (isAxiosHttpError(error) && error.response?.data) {
    const errorData = error.response.data;
    if (errorData) {
      const message = extractGenericErrorMessage(errorData);
      throw new AppError(message, error.response?.status ?? 500);
    }
  }

  throw new AppError('Error desconocido', 500);
};

/**
 * Registra un usuario mediante OAuth (Google, Facebook, Apple).
 *
 * Realiza una petición POST al endpoint `/auth/register/oauth/provider/:platform`
 * con los datos del formulario de registro social.
 * 
 * Para Google: `/auth/register/oauth/provider/google`
 * Para Facebook: `/auth/register/oauth/provider/facebook`
 * Para Apple: `/auth/register/oauth/provider/apple`
 *
 * @param fetcher - Adaptador HTTP inyectado (cumple con `HttpAdapter`).
 * @param platform - Plataforma OAuth ('google', 'facebook', 'apple').
 * @param input - Datos necesarios para el registro OAuth.
 * @returns Resultado del registro OAuth con perfil si está disponible.
 * @throws Error cuando el servidor responde con error o existe un fallo de red.
 *
 * @example
 * ```ts
 * import { totalBackendFetcher } from "@/config/total_backend.adapter";
 * import { registerOAuthUseCase } from "@/core/use-cases/auth/register-oauth.use-case";
 *
 * const result = await registerOAuthUseCase(
 *   totalBackendFetcher,
 *   'google',
 *   {
 *     fullName: "Luis Miguel Avendaño",
 *     phoneNumber: "+573001234567",
 *     departmentId: 68,
 *     municipalityId: 68001,
 *     documentType: "CC",
 *     documentNumber: "1234567890",
 *     acceptedPolicies: true,
 *     email: "usuario@example.com",
 *     authUserId: "uuid"
 *   }
 * );
 * ```
 */
export const registerOAuthUseCase = async (
  fetcher: HttpAdapter,
  platform: 'google' | 'facebook' | 'apple',
  input: OAuthRegistrationInput
): Promise<OAuthRegistrationResult> => {
  try {
    validatePlatform(platform);

    const requestBody = buildOAuthRequestBody(input);
    const endpoint = getOAuthEndpoint(platform);

    const dto = await fetcher.post<OAuthRegistrationResponseDTO>(
      endpoint,
      requestBody as unknown as Record<string, unknown>
    );

    return mapOAuthRegistrationDTOToEntity(dto);
  } catch (error: unknown) {
    // Logging del error al endpoint externo (fire-and-forget)
    const endpoint = getOAuthEndpoint(platform);
    logAuthError(error, {
      component: 'registerOAuthUseCase',
      action: 'registerOAuth',
      endpoint,
      method: 'POST',
      authType: 'oauth',
      provider: platform,
      email: input.email || null,
    });

    if (axios.isCancel(error)) {
      throw new RequestCancelledError();
    }

    handleHttpErrors(error);
    // handleGenericError siempre lanza un error, por lo que este código nunca se alcanza
    return handleGenericError(error);
  }
};


