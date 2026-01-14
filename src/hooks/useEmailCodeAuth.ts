"use client";

import { useState, useCallback, useTransition } from "react";
import { requestLoginCodeUseCase } from "@/core/use-cases/auth/request-login-code.use-case";
import { verifyLoginCodeUseCase } from "@/core/use-cases/auth/verify-login-code.use-case";
import { totalBackendFetcher } from "@/config/total_backend.adapter";
import { UserProfile } from "@/core/entities/auth.entity";

/**
 * Hook para autenticación por código de email
 * 
 * Ahora llama directamente a los use cases desde el cliente (no Server Actions).
 * 
 * Características:
 * - Usa useTransition para estados de pending
 * - Llama directamente a use cases con totalBackendFetcher
 * - Mantiene la misma interfaz pública (no rompe componentes existentes)
 * - Preserva estructura de errores del backend
 * - verifyCode establece cookies HttpOnly automáticamente (withCredentials: true)
 * 
 * @returns Objeto con estado de carga y funciones para enviar/verificar código
 */
export const useEmailCodeAuth = () => {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  /**
   * Envía código de login al correo electrónico
   * 
   * Llama directamente al use case desde el cliente.
   * 
   * @param email - Correo electrónico del usuario
   * @throws Error si la operación falla
   */
  const sendCode = useCallback(async (email: string) => {
    setError(null);
    
    return new Promise<void>((resolve, reject) => {
      startTransition(async () => {
        try {
          // Validación básica
          if (!email?.trim()) {
            const error = new Error('El correo electrónico es requerido');
            (error as any).response = { status: 400 };
            setError('El correo electrónico es requerido');
            reject(error);
            return;
          }

          // Llamar directamente al use case desde el cliente
          await requestLoginCodeUseCase(totalBackendFetcher, { email: email.trim() });
          
          resolve();
        } catch (err: any) {
          // El use case ya preserva la estructura de errores del backend
          // Extraer mensaje de error con prioridad:
          // 1. errors[0] (mensaje más específico del backend)
          // 2. status.message (mensaje del status)
          // 3. message (mensaje directo)
          // 4. message del error (NotFoundError, AppError, etc.)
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
            'Error al enviar código de login';
          setError(errorMessage);
          
          // Mantener estructura de error compatible con componentes existentes
          // Preservar responseData y response para que extractLoginErrorMessage pueda acceder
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
  }, []);

  /**
   * Verifica el código de login recibido por correo
   * 
   * Llama directamente al use case desde el cliente.
   * Las cookies HttpOnly se establecen automáticamente porque totalBackendFetcher
   * usa withCredentials: true por defecto.
   * 
   * @param email - Correo electrónico del usuario
   * @param code - Código de verificación recibido por correo
   * @returns Perfil del usuario si la verificación es exitosa
   * @throws Error si la verificación falla
   */
  const verifyCode = useCallback(async (
    email: string,
    code: string
  ): Promise<UserProfile> => {
    setError(null);
    
    return new Promise<UserProfile>((resolve, reject) => {
      startTransition(async () => {
        try {
          // Validaciones básicas
          if (!email?.trim()) {
            const error = new Error('El correo electrónico es requerido');
            (error as any).response = { status: 400 };
            setError('El correo electrónico es requerido');
            reject(error);
            return;
          }

          if (!code?.trim()) {
            const error = new Error('El código de verificación es requerido');
            (error as any).response = { status: 400 };
            setError('El código de verificación es requerido');
            reject(error);
            return;
          }

          // Llamar directamente al use case desde el cliente
          // totalBackendFetcher usa withCredentials: true por defecto,
          // por lo que las cookies HttpOnly se establecerán automáticamente
          const profile = await verifyLoginCodeUseCase(totalBackendFetcher, {
            email: email.trim(),
            code: code.trim(),
          });
          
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
            'Error al verificar código de login';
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
  }, []);

  return {
    loading: isPending,
    error,
    sendCode,
    verifyCode,
  };
};
