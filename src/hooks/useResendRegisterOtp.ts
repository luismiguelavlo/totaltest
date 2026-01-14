'use client';

import { useCallback, useState, useTransition } from 'react';
import { resendRegisterOtpUseCase } from '@/core/use-cases/auth/resend-register-otp.use-case';
import { totalBackendFetcher } from '@/config/total_backend.adapter';
import { ResendOtpResult } from '@/core/entities/auth.entity';

/**
 * Hook para reenviar código OTP de registro
 *
 * Ahora llama directamente a los use cases desde el cliente (no Server Actions).
 *
 * Características:
 * - Usa useTransition para estados de pending
 * - Llama directamente a use cases con totalBackendFetcher
 * - Mantiene la misma interfaz pública (no rompe componentes existentes)
 * - Preserva estructura de errores del backend
 *
 * @returns Objeto con:
 * - `loading`: Estado de carga de la petición
 * - `resend`: Función para reenviar el código OTP
 *
 * @example
 * ```tsx
 * const { loading, resend } = useResendRegisterOtp();
 *
 * const handleResend = async () => {
 *   try {
 *     const result = await resend("user@example.com");
 *     console.log(result.message);
 *   } catch (error) {
 *     console.error("Error al reenviar código:", error);
 *   }
 * };
 * ```
 */
export const useResendRegisterOtp = () => {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  /**
   * Reenvía el código OTP de registro al correo electrónico
   *
   * Llama directamente al use case desde el cliente.
   *
   * @param email - Correo electrónico del usuario
   * @returns Resultado del reenvío con success y mensaje opcional
   */
  const resend = useCallback(async (email: string): Promise<ResendOtpResult> => {
    setError(null);

    return new Promise<ResendOtpResult>((resolve, reject) => {
      startTransition(async () => {
        try {
          // Validación básica
          if (!email?.trim()) {
            const error = new Error('El correo electrónico es requerido');
            (error as any).response = { status: 400 };
            setError(error.message);
            reject(error);
            return;
          }

          // Llamar directamente al use case desde el cliente
          const result = await resendRegisterOtpUseCase(totalBackendFetcher, { email: email.trim() });

          resolve(result);
        } catch (err: any) {
          // El use case ya preserva la estructura de errores del backend
          // Extraer mensaje de error con prioridad
          const errorMessage =
            err?.response?.data?.errors?.[0] ??
            err?.response?.data?.status?.message ??
            err?.response?.data?.message ??
            err?.message ??
            'Error al reenviar código de registro';
          setError(errorMessage);

          // Mantener estructura de error compatible con componentes existentes
          reject(err instanceof Error ? err : new Error(errorMessage));
        }
      });
    });
  }, []);

  return {
    loading: isPending,
    error,
    resend,
  };
};
