'use client';

import { useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, RootState } from '@/store/store';
import { createClient } from '@/lib/supabase/client';
import { checkAuthStatusUseCaseThunk, invalidateAuthCache } from '@/store/slices/auth.slice';
import { logger } from '@/utils/logger';
import { useToast } from '@/contexts/ToastProvider';
import type { RegistrationMode } from '@/types/registration.types';
import { logErrorToExternalService } from '@/utils/error-logger';
import { extractErrorMessage } from '@/utils/registration-error-mapper';

/**
 * Hook para manejar la navegación después del registro exitoso
 *
 * Este hook centraliza toda la lógica relacionada con la navegación
 * después de un registro exitoso, incluyendo la sincronización OAuth
 * con el backend y la actualización del estado de autenticación.
 *
 * Características:
 * - Sincroniza OAuth con el backend (solo en modo social)
 * - Invalida el cache de autenticación
 * - Actualiza Redux con el estado de autenticación
 * - Navega a la página general con parámetros
 * - Maneja errores de forma resiliente (navega aunque falle la actualización)
 *
 * @param mode - Modo de registro ('normal' o 'social')
 * @returns Objeto con funciones para navegación post-registro
 */
export const useRegistrationNavigation = (mode: RegistrationMode) => {
  const router = useRouter();
  const dispatch = useDispatch<AppDispatch>();
  const reg = useSelector((s: RootState) => s.registration);
  const supabase = createClient();
  const toast = useToast();

  /**
   * Sincroniza OAuth con el backend
   *
   * Obtiene la sesión de Supabase y la sincroniza con el backend
   * mediante el endpoint /auth/oauth/sync. Luego actualiza el estado
   * de autenticación en Redux.
   *
   * ✨ MEJORA: Ahora valida explícitamente la respuesta y retorna
   * un resultado con success/error para manejo adecuado de errores.
   *
   * @returns Objeto con success: boolean y error opcional
   */
  const syncOAuthWithBackend = useCallback(async (): Promise<{ success: boolean; error?: string }> => {
    try {
      const {
        data: { session: supabaseSession },
      } = await supabase.auth.getSession();

      if (!supabaseSession?.access_token) {
        return { success: false, error: 'No hay sesión de Supabase activa' };
      }

      const backendUrl = process.env.NEXT_PUBLIC_TOTAL_BACKEND_URL;
      if (!backendUrl) {
        return { success: false, error: 'Backend URL no configurada' };
      }

      const baseUrl = backendUrl.replace(/\/$/, '');
      const syncEndpoint = `${baseUrl}/auth/oauth/sync`;

      try {
        // ✨ MEJORA: Validar respuesta explícitamente
        const syncResponse = await fetch(syncEndpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          credentials: 'include',
          body: JSON.stringify({
            accessToken: supabaseSession.access_token,
          }),
        });

        // Validar que la respuesta sea exitosa
        if (!syncResponse.ok) {
          const errorText = await syncResponse.text().catch(() => 'Unable to read error');
          logger.error('OAuth sync failed with non-ok response', {
            component: 'useRegistrationNavigation',
            action: 'syncOAuthWithBackend',
            status: syncResponse.status,
            statusText: syncResponse.statusText,
            error: errorText,
          });
          return {
            success: false,
            error: `Error de sincronización: ${syncResponse.status} ${syncResponse.statusText}`
          };
        }

        // Verificar que se recibieron cookies (opcional pero recomendado)
        const setCookieHeaders = syncResponse.headers.getSetCookie();
        if (!setCookieHeaders || setCookieHeaders.length === 0) {
          logger.warn('OAuth sync succeeded but no cookies received', {
            component: 'useRegistrationNavigation',
            action: 'syncOAuthWithBackend',
          });
          // No es crítico, pero es una advertencia
        }

        // Actualizar estado de autenticación
        await dispatch(checkAuthStatusUseCaseThunk());

        return { success: true };
      } catch (syncError) {
        logErrorToExternalService(
          syncError,
          'useRegistrationNavigation',
          'syncOAuthWithBackend',
          'Error al sincronizar OAuth con el backend [flat 38]'
        );
        logger.error('OAuth sync failed with exception', {
          component: 'useRegistrationNavigation',
          action: 'syncOAuthWithBackend',
          error: syncError instanceof Error ? syncError.message : String(syncError),
        });
        return {
          success: false,
          error: extractErrorMessage(syncError)
        };
      }
    } catch (syncError: any) {
      logger.error('Failed to get Supabase session for OAuth sync', {
        component: 'useRegistrationNavigation',
        action: 'syncOAuthWithBackend',
        error: syncError?.message ?? syncError,
      });
      return {
        success: false,
        error: 'Error al obtener sesión de Supabase'
      };
    }
  }, [supabase, dispatch]);

  /**
   * Maneja la confirmación del modal de éxito y navega a la página general
   *
   * ✨ MEJORA: Ahora valida explícitamente la sincronización OAuth antes de navegar.
   * Si la sincronización falla, muestra un error y no navega, permitiendo al usuario
   * reintentar o contactar soporte.
   *
   * ✨ MEJORA 3: Actualiza profile_completed SOLO después de sincronización exitosa
   * para evitar race conditions donde el usuario cierra el navegador antes de confirmar.
   *
   * Proceso:
   * 1. Si es modo social, sincroniza OAuth con backend ANTES de navegar
   * 2. Si la sincronización falla, muestra error y NO navega
   * 3. Si sincronización exitosa, actualiza profile_completed en Supabase
   * 4. Invalida cache para forzar nueva verificación
   * 5. Actualiza Redux con el estado de autenticación
   * 6. Navega a la página general con parámetros
   */
  const handleConfirmAndNavigate = useCallback(async () => {
    try {
      // 1. Si es modo social, sincronizar OAuth con backend ANTES de navegar
      if (mode === 'social') {
        const syncResult = await syncOAuthWithBackend();

        if (!syncResult.success) {
          // ✨ MEJORA: Mostrar error y permitir reintento
          toast.show({
            severity: 'error',
            summary: 'Error de sincronización',
            detail: syncResult.error ?? 'No se pudo sincronizar con el servidor. Por favor, intenta iniciar sesión nuevamente.',
          });

          // NO navegar si la sincronización falla
          // El usuario puede cerrar el modal y reintentar
          return;
        }

        // ✨ MEJORA 3: Actualizar profile_completed SOLO después de sincronización exitosa
        // Esto evita race conditions donde el usuario cierra el navegador antes de confirmar
        try {
          const { error: updateError } = await supabase.auth.updateUser({
            data: {
              profile_completed: true,
            },
          });

          if (updateError) {
            logger.error('Failed to update profile_completed after successful sync', {
              component: 'useRegistrationNavigation',
              action: 'handleConfirmAndNavigate',
              error: updateError,
            });
            // No es crítico - el usuario ya está registrado y autenticado
            // Solo afectará el próximo login OAuth (lo detectará como nuevo usuario)
            // Pero como ya está registrado, el callback lo tratará como existente
          }
        } catch (updateException: any) {
          logger.error('Exception while updating profile_completed', {
            component: 'useRegistrationNavigation',
            action: 'handleConfirmAndNavigate',
            error: updateException?.message ?? updateException,
          });
          // No es crítico - continuar con navegación
        }
      }

      // 2. Invalidar cache para forzar nueva verificación
      dispatch(invalidateAuthCache());

      // 3. Actualizar Redux con el estado de autenticación
      await dispatch(checkAuthStatusUseCaseThunk()).unwrap();

      // 4. Navegar solo si todo fue exitoso
      const params = new URLSearchParams();
      params.set('from', 'register');
      if (reg.documentNumber) {
        params.set('documentNumber', reg.documentNumber);
      }
      router.push(`/general?${params.toString()}`);
    } catch (error) {
      logger.error('Auth status update failed', {
        component: 'useRegistrationNavigation',
        action: 'handleConfirmAndNavigate',
        error,
      });

      // Si falla la actualización de Redux pero la sincronización fue exitosa,
      // navegar de todas formas (el usuario ya está autenticado)
      if (mode === 'social') {
        const params = new URLSearchParams();
        params.set('from', 'register');
        if (reg.documentNumber) {
          params.set('documentNumber', reg.documentNumber);
        }
        router.push(`/general?${params.toString()}`);
      } else {
        // En modo normal, mostrar error
        toast.show({
          severity: 'error',
          summary: 'Error',
          detail: 'Hubo un error al verificar tu sesión. Por favor, intenta iniciar sesión nuevamente.',
        });
      }
    }
  }, [router, reg.documentNumber, dispatch, mode, syncOAuthWithBackend, toast]);

  return {
    syncOAuthWithBackend,
    handleConfirmAndNavigate,
  };
};

