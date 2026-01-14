'use client';

import { useCallback } from 'react';
import { useSelector } from 'react-redux';
import { RootState } from '@/store/store';
import { createClient } from '@/lib/supabase/client';
import { useToast } from '@/contexts/ToastProvider';
import { useRegisterOAuth } from './useRegisterOAuth';
import { detectOAuthProvider } from '@/utils/oauth-provider';
import { extractErrorMessage, extractRawErrorMessage, mapErrorToField } from '@/utils/registration-error-mapper';
import { logger } from '@/utils/logger';
import type { SupabaseUser, OAuthProvider, ServerError } from '@/types/registration.types';
import { APPLE_PRIVATE_RELAY_DOMAIN, VALID_OAUTH_PROVIDERS } from '@/app/(auth)/_components/register/registration-wrapper/constants';

/**
 * Resultado de obtener usuario de Supabase
 */
interface SupabaseUserData {
  user: SupabaseUser;
  userEmail: string;
  authUserId: string;
}

/**
 * Hook para manejar el registro mediante OAuth (Google, Facebook, Apple)
 *
 * Este hook centraliza toda la lógica relacionada con el registro OAuth,
 * incluyendo la detección de Apple Private Relay, construcción de nombres,
 * y manejo de errores.
 *
 * Características:
 * - Obtiene y valida usuario de Supabase
 * - Normaliza providers OAuth
 * - Construye nombres completos con múltiples fuentes
 * - Detecta y maneja Apple Private Relay
 * - Crea payloads de registro
 * - Maneja errores y los mapea a campos del formulario
 *
 * @param provider - Provider OAuth desde props (opcional, se detecta automáticamente)
 * @returns Objeto con funciones y utilidades para registro OAuth
 */
export const useOAuthRegistration = (provider?: string) => {
  const reg = useSelector((s: RootState) => s.registration);
  const supabase = createClient();
  const toast = useToast();
  const { register: registerOAuth } = useRegisterOAuth();

  /**
   * Obtiene y valida el usuario de Supabase
   *
   * @returns Datos del usuario o null si hay error
   */
  const getSupabaseUser = useCallback(async (): Promise<SupabaseUserData | null> => {
    const { data: { user }, error: userError } = await supabase.auth.getUser();

    if (userError || !user) {
      logger.error('Failed to get Supabase user', {
        component: 'useOAuthRegistration',
        action: 'getSupabaseUser',
        error: userError?.message ?? 'User not found',
      });
      toast.show({
        severity: 'error',
        summary: 'Error',
        detail: 'No se pudo obtener la información del usuario. Por favor, intenta de nuevo.',
      });
      return null;
    }

    const userEmail = user.email;
    if (!userEmail) {
      logger.error('Supabase user has no email', {
        component: 'useOAuthRegistration',
        action: 'getSupabaseUser',
        userId: user.id,
      });
      toast.show({
        severity: 'error',
        summary: 'Error',
        detail: 'No se encontró el correo electrónico en la sesión. Por favor, intenta de nuevo.',
      });
      return null;
    }

    const authUserId = user.id;
    if (!authUserId) {
      logger.error('Supabase user has no ID', {
        component: 'useOAuthRegistration',
        action: 'getSupabaseUser',
        userEmail,
      });
      toast.show({
        severity: 'error',
        summary: 'Error',
        detail: 'No se encontró el ID del usuario. Por favor, intenta de nuevo.',
      });
      return null;
    }

    logger.info('Supabase user retrieved successfully', {
      component: 'useOAuthRegistration',
      action: 'getSupabaseUser',
      userId: authUserId,
      hasEmail: !!userEmail,
    });

    return { user, userEmail, authUserId };
  }, [supabase, toast]);

  /**
   * Normaliza el provider OAuth usando prop o detectando desde Supabase
   *
   * @param user - Usuario de Supabase
   * @returns Provider OAuth normalizado
   */
  const normalizeOAuthProvider = useCallback(
    (user: SupabaseUser): OAuthProvider => {
      const providerLower = provider?.toLowerCase();

      if (providerLower && providerLower !== 'red social' && VALID_OAUTH_PROVIDERS.includes(providerLower as OAuthProvider)) {
        return providerLower as OAuthProvider;
      }

      return detectOAuthProvider(user);
    },
    [provider]
  );

  /**
   * Construye el fullName con prioridades: formulario > Supabase metadata > email
   *
   * Prioridades:
   * 1. firstName + lastName del formulario Redux
   * 2. full_name como objeto (Apple OAuth con given_name/family_name)
   * 3. full_name, name o display_name como string
   * 4. first_name/last_name o given_name/family_name por separado
   * 5. Email como fallback
   *
   * @param user - Usuario de Supabase
   * @param userEmail - Email del usuario
   * @returns Nombre completo construido
   */
  const buildFullName = useCallback(
    (user: SupabaseUser, userEmail: string): string => {
      // Prioridad 1: Usar firstName + lastName del formulario
      if (reg.firstName) {
        const fullName = reg.lastName ? `${reg.firstName} ${reg.lastName}`.trim() : reg.firstName.trim();
        return fullName;
      }

      // Prioridad 2: Obtener de Supabase metadata (Apple OAuth como objeto)
      const fullNameObj = user.user_metadata?.full_name;
      if (fullNameObj && typeof fullNameObj === 'object') {
        const givenName = fullNameObj.given_name ?? fullNameObj.firstName ?? '';
        const familyName = fullNameObj.family_name ?? fullNameObj.lastName ?? '';
        if (givenName || familyName) {
          const fullName = `${givenName} ${familyName}`.trim();
          return fullName;
        }
      }

      // Prioridad 3: Obtener string completo de Supabase metadata
      const supabaseFullName =
        user.user_metadata?.full_name ?? user.user_metadata?.name ?? user.user_metadata?.display_name;

      if (supabaseFullName && typeof supabaseFullName === 'string' && supabaseFullName.trim()) {
        return supabaseFullName.trim();
      }

      // Prioridad 4: Intentar obtener nombre y apellido por separado
      const firstName =
        user.user_metadata?.first_name ?? user.user_metadata?.given_name ?? user.user_metadata?.firstName;
      const lastName =
        user.user_metadata?.last_name ?? user.user_metadata?.family_name ?? user.user_metadata?.lastName;

      if (firstName || lastName) {
        const fullName = `${firstName ?? ''} ${lastName ?? ''}`.trim();
        return fullName;
      }

      // Prioridad 5: Usar el email como fallback
      const fallbackName = userEmail.split('@')[0] ?? 'Usuario';
      return fallbackName;
    },
    [reg.firstName, reg.lastName]
  );

  /**
   * Valida que el fullName sea válido (no vacío y con al menos una palabra)
   *
   * @param fullName - Nombre completo a validar
   * @returns true si es válido, false en caso contrario
   */
  const validateFullName = useCallback((fullName: string): boolean => {
    if (!fullName?.trim()) {
      return false;
    }

    const palabrasFullName = fullName.split(' ').filter((w: string) => w.trim() !== '');
    return palabrasFullName.length > 0;
  }, []);

  /**
   * Detecta si un email es de Apple Private Relay
   *
   * @param email - Email a verificar
   * @returns true si es email de Apple Private Relay
   */
  const isApplePrivateRelayEmail = useCallback((email: string | null | undefined): boolean => {
    if (!email) {
      return false;
    }
    return email.toLowerCase().endsWith(APPLE_PRIVATE_RELAY_DOMAIN);
  }, []);

  /**
   * Crea el payload de registro OAuth
   *
   * ✨ ACTUALIZADO: Ahora incluye firstName y lastName del formulario
   * para preservar nombres completos con múltiples palabras.
   *
   * @param fullName - Nombre completo del usuario (para compatibilidad)
   * @param userEmail - Email a usar (puede ser del modal para Apple Private Relay o de Supabase)
   * @param authUserId - ID de autenticación de Supabase
   * @returns Payload de registro con firstName y lastName preservados
   */
  const createRegistrationPayload = useCallback(
    (fullName: string, userEmail: string, authUserId: string) => {
      return {
        fullName,  // Mantener para compatibilidad con backend
        firstName: reg.firstName?.trim() ?? undefined,  // ✨ NUEVO: Preservar nombre completo
        lastName: reg.lastName?.trim() ?? undefined,    // ✨ NUEVO: Preservar apellido completo
        phoneNumber: reg.phoneNumber,
        departmentId: reg.departmentId,
        municipalityId: reg.municipalityId,
        documentType: reg.documentType,
        documentNumber: reg.documentNumber,
        acceptedPolicies: true,
        email: userEmail,
        authUserId,
      };
    },
    [reg]
  );

  /**
   * Extrae el mensaje de error del objeto de error OAuth
   *
   * @param error - Objeto de error
   * @returns Mensaje de error extraído
   */
  const extractOAuthErrorMessage = useCallback((error: any): string => {
    if (error?.message) {
      return error.message;
    }

    const errorData = error?.response?.data;
    if (!errorData) {
      return 'Error al completar el registro. Por favor, intenta de nuevo.';
    }

    // Prioridad 1: Mensaje del array errors
    if (errorData.errors && Array.isArray(errorData.errors) && errorData.errors.length > 0) {
      return errorData.errors[0];
    }

    // Prioridad 2: Mensaje directo
    if (errorData.message) {
      return errorData.message;
    }

    // Prioridad 3: Mensaje del status
    if (errorData.status?.message) {
      return errorData.status.message;
    }

    return 'Error al completar el registro. Por favor, intenta de nuevo.';
  }, []);

  /**
   * Maneja errores del registro OAuth y los mapea a campos del formulario
   *
   * @param error - Error a manejar
   * @param setServerError - Función para establecer error del servidor
   * @param setActiveIndex - Función para cambiar el paso activo
   * @returns true si el error fue mapeado a un campo, false en caso contrario
   */
  const handleOAuthError = useCallback(
    (error: any, setServerError: (error: ServerError | null) => void, setActiveIndex: (index: number) => void): boolean => {
      // Extraer mensaje original (sin traducir) para mapear
      const rawErrorMessage = extractRawErrorMessage(error);

      // Mapear mensaje original a campo y paso (antes de traducir)
      const fieldMapping = mapErrorToField(rawErrorMessage);

      // Extraer mensaje traducido para mostrar al usuario
      const errorMessage = extractErrorMessage(error);

      if (fieldMapping) {
        logger.info('OAuth error mapped to field', {
          component: 'useOAuthRegistration',
          action: 'handleOAuthError',
          field: fieldMapping.field,
          step: fieldMapping.step,
          errorMessage,
        });
        // Establecer error del servidor y navegar al paso correcto
        const newServerError: ServerError = {
          field: fieldMapping.field,
          message: errorMessage,
          step: fieldMapping.step,
        };

        setServerError(newServerError);
        setActiveIndex(fieldMapping.step);
        return true;
      } else {
        logger.warn('OAuth error could not be mapped to a field', {
          component: 'useOAuthRegistration',
          action: 'handleOAuthError',
          rawErrorMessage,
          errorMessage,
        });
        // Si no se puede mapear, mostrar toast
        toast.show({
          severity: 'error',
          summary: 'Error',
          detail: errorMessage,
        });
        return false;
      }
    },
    [toast]
  );

  return {
    getSupabaseUser,
    normalizeOAuthProvider,
    buildFullName,
    validateFullName,
    isApplePrivateRelayEmail,
    createRegistrationPayload,
    extractOAuthErrorMessage,
    handleOAuthError,
    registerOAuth,
    supabase,
  };
};

