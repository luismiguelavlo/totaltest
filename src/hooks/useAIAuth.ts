/**
 * Custom Hook para autenticación en la API de IA
 * 
 * Hook que maneja el proceso de autenticación (login/register)
 * en la API de IA y almacena el token JWT automáticamente.
 * 
 * Ahora usa Server Actions para mayor seguridad y mejor rendimiento.
 * 
 * @module Hooks
 * @since 1.0.0
 */

import { useState, useCallback, useMemo, useTransition } from "react";
import { aiTokenManager } from "@/utils/ai-token-manager";
import { aiLoginAction } from "@/actions/ai-chat/auth/ai-login.action";
import { aiGetUserProfileAction } from "@/actions/ai-chat/auth/ai-get-user-profile.action";
import type {
  AILoginInput,
  AILoginResponse,
  AIUserProfile,
} from "@/core/entities/ai-auth.entity";

/**
 * Hook para manejar la autenticación en la API de IA
 * 
 * Proporciona:
 * - Función para login
 * - Estado de carga y error
 * - Verificación de token válido
 * - Obtención del perfil del usuario
 * 
 * @returns Objeto con funciones y estado de autenticación
 * 
 * @example
 * ```typescript
 * const { login, isAuthenticated, loading, error } = useAIAuth();
 * 
 * const handleLogin = async () => {
 *   try {
 *     await login({ username: "johndoe", password: "pass123" });
 *     // Token almacenado automáticamente
 *   } catch (error) {
 *     // El error se maneja automáticamente en el estado 'error' del hook
 *   }
 * };
 * ```
 */
export const useAIAuth = () => {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [userProfile, setUserProfile] = useState<AIUserProfile | null>(null);

  /**
   * Autentica al usuario en la API de IA (login)
   * 
   * Usa Server Action que obtiene las credenciales de las variables de entorno del servidor.
   * Las credenciales pasadas como parámetro se ignoran por seguridad (solo se usan en desarrollo).
   * 
   * @param credentials - Credenciales de login (opcional, se ignoran - el servidor usa variables de entorno)
   * @returns Promise que se resuelve cuando se completa el login
   */
  const login = useCallback(async (credentials?: AILoginInput): Promise<AILoginResponse> => {
    setError(null);

    try {
      // Usar Server Action (ignora credentials por seguridad, usa variables de entorno)
      const result = await new Promise<AILoginResponse>((resolve, reject) => {
        startTransition(async () => {
          try {
            const actionResult = await aiLoginAction();

            if (!actionResult.success || !actionResult.data) {
              const errorMessage = actionResult.error ?? 'Error al autenticar con la API de IA';
              setError(errorMessage);
              reject(new Error(errorMessage));
              return;
            }

            // Almacenar el token automáticamente
            // El token expira en 30 minutos (1800 segundos)
            aiTokenManager.setToken(actionResult.data.access_token, 1800);

            resolve(actionResult.data);
          } catch (err: any) {
            const errorMessage =
              err?.message ?? "Error al autenticar. Por favor, intenta de nuevo.";
            setError(errorMessage);
            reject(err instanceof Error ? err : new Error(errorMessage));
          }
        });
      });

      return result;
    } catch (err: any) {
      const errorMessage =
        err?.message ?? "Error al autenticar. Por favor, intenta de nuevo.";
      setError(errorMessage);
      throw err;
    }
  }, [startTransition]);

  /**
   * Obtiene el perfil del usuario autenticado
   * 
   * Usa Server Action que requiere el token JWT del cliente.
   * 
   * @returns Promise que se resuelve con el perfil del usuario
   */
  const getUserProfile = useCallback(async (): Promise<AIUserProfile> => {
    setError(null);

    // Obtener token del cliente
    const token = aiTokenManager.getToken();
    
    if (!token) {
      const errorMessage = "No hay token de autenticación. Por favor, inicia sesión primero.";
      setError(errorMessage);
      throw new Error(errorMessage);
    }

    try {
      // Usar Server Action con token
      const result = await new Promise<AIUserProfile>((resolve, reject) => {
        startTransition(async () => {
          try {
            const actionResult = await aiGetUserProfileAction(token);

            if (!actionResult.success || !actionResult.data) {
              const errorMessage = actionResult.error ?? "Error al obtener el perfil. Por favor, intenta de nuevo.";
              setError(errorMessage);
              reject(new Error(errorMessage));
              return;
            }

            setUserProfile(actionResult.data);
            resolve(actionResult.data);
          } catch (err: any) {
            const errorMessage =
              err?.message ??
              "Error al obtener el perfil. Por favor, intenta de nuevo.";
            setError(errorMessage);
            reject(err instanceof Error ? err : new Error(errorMessage));
          }
        });
      });

      return result;
    } catch (err: any) {
      const errorMessage =
        err?.message ??
        "Error al obtener el perfil. Por favor, intenta de nuevo.";
      setError(errorMessage);
      throw err;
    }
  }, [startTransition]);

  /**
   * Cierra la sesión y limpia el token
   */
  const logout = useCallback(() => {
    aiTokenManager.clearToken();
    setUserProfile(null);
    setError(null);
  }, []);

  /**
   * Verifica si hay un token válido
   * Usa useMemo para evitar recálculos innecesarios
   */
  const isAuthenticated = useMemo(() => {
    return aiTokenManager.isTokenValid();
  }, [userProfile]); // Se recalcula cuando cambia el perfil del usuario

  return {
    login,
    getUserProfile,
    logout,
    isAuthenticated,
    loading: isPending,
    error,
    userProfile,
  };
};

