"use client";

import { useTransition, useCallback } from "react";
import { getTokenAction } from "@/actions/cart/get-token.action";

/**
 * Hook para obtener token de autenticación de la API de SCI
 * 
 * Usa Server Action que obtiene las credenciales directamente del servidor
 * (variables de entorno UAPI y PAPI), manteniéndolas seguras.
 * 
 * @returns Objeto con `isLoading` y función `getToken`
 * 
 * @example
 * ```typescript
 * const { getToken, isLoading } = useGetToken();
 * 
 * const handleGetToken = async () => {
 *   try {
 *     const token = await getToken();
 *     // Usar token para checkout
 *   } catch (error) {
 *     // Manejar error
 *   }
 * };
 * ```
 */
export const useGetToken = () => {
  const [isPending, startTransition] = useTransition();

  /**
   * Obtiene token de autenticación de la API de SCI
   * 
   * @returns Promise que se resuelve con el token de autenticación
   * @throws Error si la operación falla
   */
  const getToken = useCallback(async (): Promise<string> => {
    return new Promise<string>((resolve, reject) => {
      startTransition(async () => {
        try {
          const result = await getTokenAction();

          if (!result.success || !result.data) {
            const errorMessage = result.error ?? 'Error al obtener token de autenticación';
            reject(new Error(errorMessage));
            return;
          }

          resolve(result.data);
        } catch (err: unknown) {
          const errorMessage = err instanceof Error ? err.message : 'Error al obtener token de autenticación';
          reject(new Error(errorMessage));
        }
      });
    });
  }, [startTransition]);

  return {
    isLoading: isPending,
    getToken,
  };
};

