import { HttpAdapter } from '@/config/http/http.adapter';
import { ResendOtpInput, ResendOtpResult } from '@/core/entities/auth.entity';
import { AppError, AuthenticationError, RequestCancelledError, isAxiosHttpError } from '@/core/types/error.types';
import { logErrorToExternalService } from '@/utils/error-logger';
import axios from 'axios';

/**
 * Reenvía el OTP al correo del usuario.
 *
 * @param fetcher - Adaptador HTTP inyectado.
 * @param input - { email }
 * @returns Resultado estándar con success y mensaje opcional
 * @throws Error - Si la API responde error o hay fallo de red
 */
export const resendOtpUseCase = async (
  fetcher: HttpAdapter,
  input: ResendOtpInput
): Promise<ResendOtpResult> => {
  try {
    const dto = await fetcher.post<{ success?: boolean; message?: string }>(
      "/auth/login/resend-otp",
      { email: input.email }
    );
    return {
      success: Boolean(dto?.success ?? true),
      message: dto?.message,
    };
  } catch (error: unknown) {
    if (axios.isCancel(error)) {
      throw new RequestCancelledError();
    }

    if (isAxiosHttpError(error) && error.response?.status === 401) {
      throw new AuthenticationError();
    }

    logErrorToExternalService(
      error,
      'resendOtpUseCase',
      'resendOtp',
      'Error al reenviar el OTP [flat 20]'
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


