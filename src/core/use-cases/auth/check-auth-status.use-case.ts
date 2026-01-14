/**
 * Caso de uso: Verificar estado de autenticación (/auth/me)
 *
 * Este caso de uso consulta el endpoint `/auth/me` del backend para
 * determinar si existe una sesión válida para el usuario. Sigue el mismo
 * patrón e inyección de dependencias que los demás casos de uso del módulo
 * de autenticación.
 *
 * - Inyección de dependencias a través de `HttpAdapter`
 * - Manejo de errores centralizado con `handleError`
 * - Mapeo de DTO de infraestructura a entidad de dominio (`UserProfile`)
 *
 * @module use-cases/auth
 * @author Sistema Total
 * @since 1.0.0
 */
import { HttpAdapter } from '@/config/http/http.adapter';
import { UserProfile } from '@/core/entities/auth.entity';
import { AppError, AuthenticationError, RequestCancelledError, isAxiosHttpError } from '@/core/types/error.types';
import { isAuthMeSuccessResponse } from '@/infraestructure/interfaces/auth-me-response.interface';
import { mapAuthMeResponseToProfile } from '@/infraestructure/mappers/auth.mappers';
import { totalBackendFetcher } from '@/config/total_backend.adapter';
import axios from 'axios';
import { logErrorToExternalService } from '@/utils/error-logger';

/**
 * Verifica el estado de autenticación del usuario contra /auth/me
 *
 * @param fetcher - Adapter HTTP inyectado (cumple con `HttpAdapter`).
 * @returns Perfil de usuario autenticado.
 * @throws Error - Cuando el servidor responde 401/errores de red.
 */
/**
 * Verifica el estado de autenticación del usuario contra `/auth/me`.
 *
 * Realiza una petición GET al endpoint `/auth/me` usando el adapter HTTP
 * inyectado. Si la respuesta indica una sesión válida (success=true),
 * mapea el DTO a la entidad de dominio `UserProfile` y la retorna.
 *
 * @param fetcher - Adapter HTTP inyectado (cumple con `HttpAdapter`).
 * @returns Entidad `UserProfile` cuando el usuario está autenticado.
 * @throws {Error} Cuando el servidor responde 401 (no autenticado),
 *                 datos inválidos o se produce un error de red.
 *
 * @example
 * ```ts
 * import { totalBackendFetcher } from '@/config/total_backend.adapter';
 * import { checkAuthStatusUseCase } from '@/core/use-cases/auth/check-auth-status.use-case';
 *
 * try {
 *   const profile = await checkAuthStatusUseCase(totalBackendFetcher);
 *   // Usuario autenticado → redirigir a /general
 * } catch (error) {
 *   // No autenticado → redirigir a /login-options
 * }
 * ```
 *
 * @remarks
 * Este caso de uso solo retorna cuando la sesión es válida. Para un
 * contrato no-excepcional, envolver el llamado en una capa que capture
 * el error y derive a un objeto discriminado (fulfilled/rejected).
 */
// Helper: Crear error estructurado
const createStructuredError = (status: number, message: string) => {
  return { status, response: { data: { message } } };
};

// Helper: Procesar contrato de respuesta exitosa (success+data)
const processSuccessResponseContract = (dto: any): UserProfile => {
  if (!isAuthMeSuccessResponse(dto)) {
    throw createStructuredError(401, 'No autenticado');
  }

  const profile = mapAuthMeResponseToProfile(dto);
  if (!profile) {
    throw createStructuredError(500, 'Datos inválidos de usuario');
  }

  return profile;
};

// Helper: Procesar contrato de perfil directo (profile)
const processProfileContract = (dto: any): UserProfile => {
  const p = dto.profile ?? {};
  const userProfile: UserProfile = {
    id: String(p.id ?? ''),
    email: String(p.email ?? ''),
    fullName: String(p.fullName ?? p.name ?? ''),
    phoneNumber: String(p.phoneNumber ?? p.phone ?? ''),
    department: String(p.department ?? ''),
  };

  if (!userProfile.id) {
    throw createStructuredError(500, 'Perfil inválido (sin id)');
  }

  return userProfile;
};

// Helper: Extraer mensaje de error
const extractErrorMessage = (error: unknown): string => {

  logErrorToExternalService(error, 'CheckAuthStatusUseCase', 'extractErrorMessage', 'Error al extraer mensaje de error [flat 11]');

  if (isAxiosHttpError(error)) {
    return error.response?.data?.message ?? 'Error desconocido';
  }

  if (typeof error === 'object' && error !== null && 'response' in error) {
    const response = (error as { response?: { data?: { message?: string } } }).response;
    return response?.data?.message ?? 'Error desconocido';
  }

  return 'Error desconocido';
};

// Helper: Extraer código de estado de error
const extractErrorStatus = (error: unknown): number => {
  if (isAxiosHttpError(error)) {
    return error.response?.status ?? 500;
  }

  if (typeof error === 'object' && error !== null && 'status' in error) {
    return (error as { status: number }).status;
  }

  return 500;
};

// Helper: Manejar errores de autenticación
const handleAuthError = (error: unknown): never => {
  if (axios.isCancel(error)) {
    throw new RequestCancelledError();
  }

  if (isAxiosHttpError(error) && error.response?.status === 401) {
    throw new AuthenticationError();
  }

  if (typeof error === 'object' && error !== null && 'status' in error) {
    const status = (error as { status: number }).status;
    if (status === 401) {
      throw new AuthenticationError();
    }
    const message = extractErrorMessage(error);
    throw new AppError(message, status);
  }

  const message = extractErrorMessage(error);
  const status = extractErrorStatus(error);
  throw new AppError(message, status);
};

// Helper: Procesar respuesta del backend
const processAuthResponse = (dto: any): UserProfile => {
  // Soportar ambos contratos:
  // A) Nuestro contrato (success+data)
  if (dto && typeof dto === 'object' && 'success' in dto) {
    return processSuccessResponseContract(dto);
  }

  // B) Contrato real del backend observado: { profile: {...}, session: {...} }
  if (dto && typeof dto === 'object' && 'profile' in dto) {
    return processProfileContract(dto);
  }

  // Si llega aquí con 200 pero sin formas conocidas, consideramos no autenticado
  throw createStructuredError(401, 'No autenticado');
};

export const checkAuthStatusUseCase = async (fetcher?: HttpAdapter): Promise<UserProfile> => {
  try {
    const adapter: HttpAdapter = fetcher ?? totalBackendFetcher;
    const dto: any = await adapter.get<any>(`/auth/me`, { withCredentials: true });
    return processAuthResponse(dto);
  } catch (error: unknown) {
    // handleAuthError siempre lanza un error, por lo que este código nunca se alcanza
    return handleAuthError(error);
  }
};
