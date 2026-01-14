import { HttpAdapter } from '@/config/http/http.adapter';
import { ResendOtpInput, ResendOtpResult } from '@/core/entities/auth.entity';
import { AppError, AuthenticationError, RequestCancelledError, isAxiosHttpError } from '@/core/types/error.types';
import { ResendRegisterOtpResponseDTO } from '@/infraestructure/interfaces/resend-register-otp-response.interface';
import { mapResendRegisterOtpDTOToEntity } from '@/infraestructure/mappers/resend-register-otp.mappers';
import { logErrorToExternalService } from '@/utils/error-logger';
import axios from 'axios';

/**
 * Reenvía el código OTP de registro al correo del usuario.
 *
 * @param fetcher - Adaptador HTTP inyectado (cumple con `HttpAdapter`).
 * @param input - Datos necesarios para reenviar el OTP (incluye `email`).
 * @returns Resultado del reenvío con `success` y `message`.
 * @throws Error - Cuando el servidor responde con error o existe un fallo de red.
 *
 * @example
 * ```ts
 * import { totalBackendFetcher } from "@/config/total_backend.adapter";
 * import { resendRegisterOtpUseCase } from "@/core/use-cases/auth/resend-register-otp.use-case";
 * 
 * const result = await resendRegisterOtpUseCase(totalBackendFetcher, {
 *   email: "user@example.com",
 * });
 * ```
 */
export const resendRegisterOtpUseCase = async (
  fetcher: HttpAdapter,
  input: ResendOtpInput
): Promise<ResendOtpResult> => {
  try {
    const dto = await fetcher.post<ResendRegisterOtpResponseDTO>(
      "/auth/register/resend-otp",
      { email: input.email }
    );
    return mapResendRegisterOtpDTOToEntity(dto);
  } catch (error: unknown) {
    if (axios.isCancel(error)) {
      throw new RequestCancelledError();
    }

    if (isAxiosHttpError(error) && error.response?.status === 401) {
      throw new AuthenticationError();
    }

    logErrorToExternalService(
      error,
      'resendRegisterOtpUseCase',
      'resendRegisterOtp',
      'Error al reenviar el OTP de registro [flat 21]'
    )

    throw new AppError(
      isAxiosHttpError(error)
        ? error.response?.data?.message ?? 'Error desconocido'
        : 'Error desconocido',
      isAxiosHttpError(error)
        ? error.response?.status ?? 500
        : 500
    );
  }
};

