'use client';

import { useCallback, useState, useTransition } from 'react';
import { useSelector } from 'react-redux';
import { RootState } from '@/store/store';
import { requestRegisterCodeUseCase } from '@/core/use-cases/auth/request-register-code.use-case';
import { verifyRegisterCodeUseCase } from '@/core/use-cases/auth/verify-register-code.use-case';
import { totalBackendFetcher } from '@/config/total_backend.adapter';
import { RegistrationData, UserProfile } from '@/core/entities/auth.entity';

/**
 * Hook para registro por código de email
 *
 * Ahora llama directamente a los use cases desde el cliente (no Server Actions).
 *
 * Características:
 * - Usa useTransition para estados de pending
 * - Llama directamente a use cases con totalBackendFetcher
 * - Mantiene acceso a Redux registration state
 * - Mantiene la misma interfaz pública (no rompe componentes existentes)
 * - Preserva estructura de errores del backend
 * - verifyCode establece cookies HttpOnly automáticamente (withCredentials: true)
 *
 * @returns Objeto con estado de carga y funciones para enviar/verificar código de registro
 */
export const useRegisterByEmail = () => {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  // Mantener acceso a Redux registration state (igual que antes)
  const reg = useSelector((s: RootState) => s.registration);

  /**
   * Envía código de registro al correo electrónico
   * Usa los datos del Redux registration state
   *
   * Llama directamente al use case desde el cliente.
   */
  const sendCode = useCallback(async () => {
    setError(null);

    return new Promise<void>((resolve, reject) => {
      startTransition(async () => {
        try {
          // Convertir Redux state a RegistrationData
          const registrationData: RegistrationData = {
            email: reg.email,
            firstName: reg.firstName,
            lastName: reg.lastName,
            phoneNumber: reg.phoneNumber,
            departmentId: reg.departmentId,
            municipalityId: reg.municipalityId,
            documentType: reg.documentType,
            documentNumber: reg.documentNumber,
          };

          // Llamar directamente al use case desde el client
          await requestRegisterCodeUseCase(totalBackendFetcher, registrationData);

          resolve();
        } catch (err: any) {
          // El use case ya preserva la estructura de errores del backend
          // Extraer mensaje de error con prioridad
          const errorMessage =
            err?.response?.data?.errors?.[0] ??
            err?.response?.data?.status?.message ??
            err?.response?.data?.message ??
            err?.message ??
            'Error al enviar código de registro';
          setError(errorMessage);

          // Mantener estructura de error compatible con componentes existentes
          reject(err instanceof Error ? err : new Error(errorMessage));
        }
      });
    });
  }, [reg]);

  /**
   * Verifica el código de registro recibido por correo
   *
   * Llama directamente al use case desde el cliente.
   * Las cookies HttpOnly se establecen automáticamente porque totalBackendFetcher
   * usa withCredentials: true por defecto.
   *
   * @param token - Código de verificación recibido por correo
   * @returns Perfil del usuario si la verificación es exitosa
   */
  const verifyCode = useCallback(
    async (token: string): Promise<UserProfile> => {
      setError(null);

      return new Promise<UserProfile>((resolve, reject) => {
        startTransition(async () => {
          try {
            // Validación básica
            if (!token?.trim()) {
              const error = new Error('El código de verificación es requerido');
              (error as any).response = { status: 400 };
              setError('El código de verificación es requerido');
              reject(error);
              return;
            }

            // Combinar Redux state con el token
            const registrationData = {
              email: reg.email,
              firstName: reg.firstName,
              lastName: reg.lastName,
              phoneNumber: reg.phoneNumber,
              departmentId: reg.departmentId,
              municipalityId: reg.municipalityId,
              documentType: reg.documentType,
              documentNumber: reg.documentNumber,
              token: token.trim(),
            };

            // Llamar directamente al use case desde el cliente
            // totalBackendFetcher usa withCredentials: true por defecto,
            // por lo que las cookies HttpOnly se establecerán automáticamente

            const profile = await verifyRegisterCodeUseCase(totalBackendFetcher, registrationData);

            resolve(profile);
          } catch (err: any) {
            // El use case ya preserva la estructura de errores del backend
            // Extraer mensaje de error con prioridad:
            // 1. errors[0] (mensaje más específico del backend)
            // 2. status.message (mensaje del status)
            // 3. message (mensaje directo)
            // 4. message del error (AuthenticationError, AppError, etc.)
            // 5. Default
            const errorMessage =
              (err?.responseData?.errors && Array.isArray(err.responseData.errors) && err.responseData.errors.length > 0
                ? err.responseData.errors[0]
                : null) ??
              err?.responseData?.status?.message ??
              err?.responseData?.message ??
              err?.response?.data?.errors?.[0] ??
              err?.response?.data?.status?.message ??
              err?.response?.data?.message ??
              err?.message ??
              'Error al verificar código de registro';
            setError(errorMessage);

            // Mantener estructura de error compatible con componentes existentes
            // Preservar responseData y response para que extractVerificationErrorMessage pueda acceder
            const errorToReject = err instanceof Error ? err : new Error(errorMessage);
            if (err?.responseData) {
              (errorToReject as any).responseData = err.responseData;
            }
            if (err?.response) {
              (errorToReject as any).response = err.response;
            }
            reject(errorToReject);
          }
        });
      });
    },
    [reg]
  );

  return {
    loading: isPending,
    error,
    sendCode,
    verifyCode,
  };
};
