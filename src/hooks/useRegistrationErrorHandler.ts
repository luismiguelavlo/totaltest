'use client';

import { useState, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useSelector } from 'react-redux';
import { RootState } from '@/store/store';
import { useToast } from '@/contexts/ToastProvider';
import { extractErrorMessage, extractRawErrorMessage, mapErrorToField } from '@/utils/registration-error-mapper';
import { logger } from '@/utils/logger';
import type { ServerError } from '@/types/registration.types';

/**
 * Hook para manejar errores del servidor en el proceso de registro
 *
 * Este hook centraliza toda la lógica relacionada con el manejo de errores
 * del servidor, incluyendo el mapeo de errores a campos específicos del
 * formulario, navegación automática al paso correcto, y redirección para
 * errores de email.
 *
 * Características:
 * - Mantiene el estado del error del servidor
 * - Mapea errores a campos específicos del formulario
 * - Navega automáticamente al paso correcto cuando hay un error mapeado
 * - Redirige a login-options cuando el error es de email
 * - Muestra toasts cuando no se puede mapear el error
 *
 * @returns Objeto con estado y funciones para manejo de errores
 */
export const useRegistrationErrorHandler = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const reg = useSelector((s: RootState) => s.registration);
  const toast = useToast();
  const [serverError, setServerError] = useState<ServerError | null>(null);

  /**
   * Maneja un error del servidor y lo mapea a un campo específico
   *
   * Proceso:
   * 1. Extrae el mensaje original (sin traducir) para mapear
   * 2. Mapea el mensaje original a campo y paso
   * 3. Extrae el mensaje traducido para mostrar al usuario
   * 4. Si el error es de email, redirige a login-options
   * 5. Si el error se puede mapear, establece el error del servidor y navega al paso correcto
   * 6. Si no se puede mapear, muestra un toast
   *
   * @param error - Error del servidor
   * @param setActiveIndex - Función para cambiar el paso activo
   * @returns true si el error fue manejado (mapeado o redirigido), false en caso contrario
   */
  const handleServerError = useCallback(
    (error: any, setActiveIndex: (index: number) => void): boolean => {
      // Extraer mensaje original (sin traducir) para mapear
      const rawErrorMessage = extractRawErrorMessage(error);

      // Mapear mensaje original a campo y paso (antes de traducir)
      const fieldMapping = mapErrorToField(rawErrorMessage);

      // Extraer mensaje traducido para mostrar al usuario
      const errorMessage = extractErrorMessage(error);

      if (fieldMapping) {
        // Si el error es de email, redirigir a login-options
        if (fieldMapping.field === 'email') {
          logger.warn('Email error detected, redirecting to login-options', {
            component: 'useRegistrationErrorHandler',
            action: 'handleServerError',
            field: fieldMapping.field,
            errorMessage,
          });
          // Obtener email del store o de query params como fallback
          const emailValue = reg.email ?? searchParams.get('email') ?? '';
          const params = new URLSearchParams();
          params.set('emailError', errorMessage);
          params.set('email', emailValue);
          params.set('from', 'register');
          router.push(`/login-options?${params.toString()}`);
          return true;
        }

        // Para otros errores, establecer error del servidor y navegar al paso correcto
        logger.info('Server error mapped to field', {
          component: 'useRegistrationErrorHandler',
          action: 'handleServerError',
          field: fieldMapping.field,
          step: fieldMapping.step,
          errorMessage,
        });

        const newServerError: ServerError = {
          field: fieldMapping.field,
          message: errorMessage,
          step: fieldMapping.step,
        };

        setServerError(newServerError);

        // Navegar al paso correcto
        setActiveIndex(fieldMapping.step);
        return true;
      } else {
        // Si no se puede mapear, mostrar toast
        logger.warn('Server error could not be mapped to a field', {
          component: 'useRegistrationErrorHandler',
          action: 'handleServerError',
          rawErrorMessage,
          errorMessage,
        });
        toast.show({
          severity: 'error',
          summary: 'Error',
          detail: errorMessage,
        });
        return false;
      }
    },
    [router, reg.email, searchParams, toast]
  );

  /**
   * Limpia el error del servidor
   *
   * Útil cuando el usuario corrige el error o cuando se navega a otro paso.
   */
  const clearServerError = useCallback(() => {
    setServerError(null);
  }, []);

  return {
    serverError,
    setServerError,
    handleServerError,
    clearServerError,
  };
};

