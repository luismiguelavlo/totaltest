import { HttpAdapter } from '@/config/http/http.adapter';
import { RegistrationData } from '@/core/entities/auth.entity';
import {
  AppError,
  AuthenticationError,
  ValidationError,
  RequestCancelledError,
  isAxiosHttpError,
} from '@/core/types/error.types';
import { getDocumentAcronym } from '@/helpers/validation-helpers';
import { logAuthError, logErrorToExternalService } from '@/utils/error-logger';
import axios from 'axios';

/**
 * Envía el código de verificación para registro al correo del usuario.
 *
 * @param fetcher - Adaptador HTTP inyectado (cumple con `HttpAdapter`).
 * @param data - Datos de registro requeridos para componer el payload (se normaliza `documentType`).
 * @returns Promesa que se resuelve sin valor si la solicitud fue aceptada por el backend.
 * @throws Error - Cuando el servidor responde con error o existe un fallo de red.
 *
 * @example
 * ```ts
 * import { totalBackendFetcher } from "@/config/total_backend.adapter";
 * import { requestRegisterCodeUseCase } from "@/core/use-cases/auth/request-register-code.use-case";
 *
 * await requestRegisterCodeUseCase(totalBackendFetcher, {
 *   email: "user@example.com",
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
export const requestRegisterCodeUseCase = async (fetcher: HttpAdapter, data: RegistrationData): Promise<void> => {
  try {
    const payload = {
      email: data.email,
      firstName: data.firstName,
      lastName: data.lastName,
      phoneNumber: data.phoneNumber,
      departmentId: data.departmentId,
      municipalityId: data.municipalityId,
      documentType: getDocumentAcronym(data.documentType),
      documentNumber: data.documentNumber,
    };

    await fetcher.post(`/auth/register/email`, payload);
  } catch (error: unknown) {
    // Logging del error al endpoint externo (fire-and-forget)
    logAuthError(error, {
      component: 'requestRegisterCodeUseCase',
      action: 'requestRegisterCode',
      endpoint: '/auth/register/email',
      method: 'POST',
      authType: 'code',
      email: data.email || null,
    });

    if (axios.isCancel(error)) {
      throw new RequestCancelledError();
    }

    if (isAxiosHttpError(error) && error.response?.status === 401) {
      throw new AuthenticationError();
    }

    if (isAxiosHttpError(error) && error.response?.status === 400) {
      const validationErrors = error.response?.data?.errors;
      const message = error.response?.data?.message ?? error.response?.data?.status?.message ?? 'Error de validación';
      throw new ValidationError(message, validationErrors);
    }

    logErrorToExternalService(
      error,
      'requestRegisterCodeUseCase',
      'requestRegisterCode',
      'Error al enviar el código de verificación [flat 19]'
    )

    throw new AppError(
      isAxiosHttpError(error)
        ? error.response?.data?.message ?? error.response?.data?.status?.message ?? 'Error desconocido'
        : 'Error desconocido',
      isAxiosHttpError(error) ? error.response?.status ?? 500 : 500
    );
  }
};
