'use client';

import { useCallback, useState, useTransition } from 'react';
import { registerOAuthUseCase } from '@/core/use-cases/auth/register-oauth.use-case';
import { totalBackendFetcher } from '@/config/total_backend.adapter';
import { createClient } from '@/lib/supabase/client';
import { OAuthRegistrationInput, OAuthRegistrationResult } from '@/core/entities/auth.entity';

/**
 * Hook para registro mediante OAuth (Google, Facebook, Apple)
 *
 * Ahora llama directamente a los use cases desde el cliente (no Server Actions).
 *
 * Características:
 * - Usa useTransition para estados de pending
 * - Llama directamente a use cases con totalBackendFetcher
 * - Maneja sesión de Supabase en el cliente
 * - Mantiene la misma interfaz pública (no rompe componentes existentes)
 * - Preserva estructura de errores del backend
 *
 * IMPORTANTE: El flujo OAuth debe completarse primero en el cliente:
 * 1. Usuario hace click en "Continuar con Google" → Supabase OAuth (cliente)
 * 2. Supabase redirige a /auth/callback → Crea sesión
 * 3. Usuario completa formulario → register() (cliente, usa use case directamente)
 *
 * @returns Objeto con estado de carga, error y función para registrar
 */
export const useRegisterOAuth = () => {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  /**
   * Registra un usuario mediante OAuth.
   *
   * IMPORTANTE: Requiere que el usuario ya tenga sesión de Supabase
   * (autenticado con Google/Facebook/Apple). Verifica esto en el cliente.
   *
   * Llama directamente al use case desde el cliente.
   *
   * @param platform - Plataforma OAuth ('google', 'facebook', 'apple').
   * @param input - Datos necesarios para el registro OAuth.
   * @returns Resultado del registro con perfil si está disponible.
   * @throws Error si el registro falla.
   */
  const register = useCallback(
    async (
      platform: 'google' | 'facebook' | 'apple',
      input: OAuthRegistrationInput
    ): Promise<OAuthRegistrationResult> => {
      setError(null);

      return new Promise<OAuthRegistrationResult>((resolve, reject) => {
        startTransition(async () => {
          try {
            // Validar que el platform sea válido
            if (!['google', 'facebook', 'apple'].includes(platform)) {
              const error = new Error(`Platform inválido: ${platform}. Debe ser 'google', 'facebook' o 'apple'`);
              (error as any).response = { status: 400 };
              setError(error.message);
              reject(error);
              return;
            }

            // ✨ MEJORA: Verificar y refrescar sesión si es necesario
            const supabase = createClient();
            let { data: { session }, error: sessionError } = await supabase.auth.getSession();

            // Si no hay sesión o está expirada, intentar refrescar
            if (sessionError || !session?.access_token) {
              // Intentar refrescar la sesión
              const { data: refreshData, error: refreshError } = await supabase.auth.refreshSession();
              
              if (refreshError || !refreshData.session) {
                const error = new Error(
                  'Tu sesión ha expirado. Por favor, vuelve a autenticarte con el proveedor OAuth.'
                );
                (error as any).response = { status: 401 };
                (error as any).requiresReauth = true; // Flag para redirigir
                setError(error.message);
                reject(error);
                return;
              }

              session = refreshData.session;
            }

            // Validar que authUserId coincida con el usuario de la sesión
            if (input.authUserId !== session.user.id) {
              const error = new Error('El ID de usuario no coincide con la sesión activa');
              (error as any).response = { status: 403 };
              setError(error.message);
              reject(error);
              return;
            }

            // Llamar directamente al use case desde el cliente
            const result = await registerOAuthUseCase(totalBackendFetcher, platform, input);

            resolve(result);
          } catch (err: any) {
            // El use case ya preserva la estructura de errores del backend
            // Extraer mensaje de error con prioridad
            const errorMessage =
              err?.response?.data?.errors?.[0] ??
              err?.response?.data?.status?.message ??
              err?.response?.data?.message ??
              err?.message ??
              'Error al registrar usuario OAuth';
            setError(errorMessage);

            // ✨ MEJORA: Si requiere reautenticación, preservar el flag
            if (err?.requiresReauth) {
              const errorToReject = err instanceof Error ? err : new Error(errorMessage);
              (errorToReject as any).requiresReauth = true;
              reject(errorToReject);
              return;
            }

            // Mantener estructura de error compatible con componentes existentes
            reject(err instanceof Error ? err : new Error(errorMessage));
          }
        });
      });
    },
    []
  );

  return {
    loading: isPending,
    error,
    register,
  };
};
