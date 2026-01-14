'use server';

import { getTokenUseCase } from '@/core/use-cases/sci-auth/get-token.use-case';
import { totalSciApiFetcher } from '@/config/total-sci-api.adapter';
import { getErrorStatus, getErrorMessage, isAxiosHttpError } from '@/core/types/error.types';

/**
 * Resultado de la Server Action para obtener token de autenticación SCI
 */
export interface GetTokenActionResult {
  success: boolean;
  data?: string;
  error?: string;
  statusCode?: number;
}

/**
 * Server Action para obtener token de autenticación de la API de SCI
 * 
 * Usa credenciales desde variables de entorno del servidor (UAPI, PAPI).
 * Esto mantiene las credenciales seguras y no las expone al cliente.
 * 
 * Ventajas de usar Server Action:
 * - Credenciales seguras en servidor
 * - No expone detalles de error al cliente
 * - Mejor manejo de errores
 * 
 * @returns Resultado de la operación con el token de autenticación si es exitoso
 * 
 * @example
 * ```typescript
 * "use client";
 * 
 * import { getTokenAction } from "@/actions/cart/get-token.action";
 * 
 * const result = await getTokenAction();
 * 
 * if (result.success && result.data) {
 *   // Usar token para checkout
 *   const token = result.data;
 * }
 * ```
 */
export async function getTokenAction(): Promise<GetTokenActionResult> {
  try {
    // Obtener credenciales de variables de entorno del servidor
    const username = process.env.UAPI;
    const password = process.env.PAPI;

    // Validar que existan las credenciales
    if (!username || !password) {
      return {
        success: false,
        error: 'Las credenciales de autenticación para la API de SCI no están configuradas.',
        statusCode: 500,
      };
    }

    // Ejecutar use case (reutiliza lógica existente)
    const token = await getTokenUseCase(totalSciApiFetcher, {
      Username: username,
      Password: password,
    });

    return {
      success: true,
      data: token,
    };
  } catch (error: unknown) {
    // Preservar estructura de errores del backend para UI
    const statusCode = getErrorStatus(error);
    const backendMessage = isAxiosHttpError(error)
      ? error.response?.data?.message ?? error.response?.data?.status?.message
      : undefined;

    // Extraer mensaje de error
    let errorMessage = 'Error al obtener token de autenticación';

    if (backendMessage) {
      errorMessage = backendMessage;
    } else {
      errorMessage = getErrorMessage(error, errorMessage);
    }

    return {
      success: false,
      error: errorMessage,
      statusCode,
    };
  }
}


