'use server';

import { AxiosAdapter } from '@/config/http/axios.adapter';
import { aiLoginUseCase } from '@/core/use-cases/ai-chat/ai-login.use-case';
import { AILoginResponse } from '@/core/entities/ai-auth.entity';
import { getErrorStatus, getErrorMessage, isAxiosHttpError } from '@/core/types/error.types';

/**
 * Resultado de la Server Action para login en la API de IA
 */
export interface AILoginActionResult {
  success: boolean;
  data?: AILoginResponse;
  error?: string;
  statusCode?: number;
}

/**
 * Server Action para autenticarse en la API de IA
 *
 * Usa credenciales desde variables de entorno del servidor (AI_USERNAME, AI_PASSWORD).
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
 * import { aiLoginAction } from "@/actions/ai-chat/auth/ai-login.action";
 *
 * const result = await aiLoginAction();
 *
 * if (result.success && result.data) {
 *   // Almacenar token en cliente
 *   aiTokenManager.setToken(result.data.access_token, 1800);
 * }
 * ```
 */
export async function aiLoginAction(): Promise<AILoginActionResult> {
  try {
    // Obtener credenciales de variables de entorno del servidor
    const username = process.env.AI_USERNAME;
    const password = process.env.AI_PASSWORD;

    // Validar que existan las credenciales
    if (!username || !password) {
      return {
        success: false,
        error: 'Las credenciales de autenticación para la API de IA no están configuradas.',
        statusCode: 500,
      };
    }

    // Obtener base URL de la API de IA
    const aiUrl = process.env.NEXT_PUBLIC_TOTAL_IA_URL;

    if (!aiUrl) {
      return {
        success: false,
        error: 'La URL de la API de IA no está configurada.',
        statusCode: 500,
      };
    }

    // Crear adapter para la API de IA (sin token, ya que es login)
    const fetcher = new AxiosAdapter({
      baseURL: aiUrl,
    });

    // Ejecutar use case (reutiliza lógica existente)
    const response = await aiLoginUseCase(fetcher, {
      username,
      password,
    });

    return {
      success: true,
      data: response,
    };
  } catch (error: unknown) {
    // Preservar estructura de errores del backend para UI
    const statusCode = getErrorStatus(error);
    const backendMessage = isAxiosHttpError(error)
      ? error.response?.data?.message ?? error.response?.data?.status?.message
      : undefined;

    // Extraer mensaje de error
    let errorMessage = 'Error al autenticar con la API de IA';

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
