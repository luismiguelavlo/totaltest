'use server';

import { AuthenticatedAxiosAdapter } from '@/config/http/authenticated-axios.adapter';
import { aiGetUserProfileUseCase } from '@/core/use-cases/ai-chat/ai-get-user-profile.use-case';
import { AIUserProfile } from '@/core/entities/ai-auth.entity';
import { getErrorStatus, getErrorMessage, isAxiosHttpError } from '@/core/types/error.types';

/**
 * Resultado de la Server Action para obtener perfil de usuario de la API de IA
 */
export interface AIGetUserProfileActionResult {
  success: boolean;
  data?: AIUserProfile;
  error?: string;
  statusCode?: number;
}

/**
 * Server Action para obtener el perfil del usuario autenticado en la API de IA
 *
 * Requiere un token JWT válido que se pasa como parámetro desde el cliente.
 * El token se obtiene del `aiTokenManager` en el cliente.
 *
 * Ventajas de usar Server Action:
 * - Se ejecuta en el servidor (más seguro)
 * - No expone detalles de error al cliente
 * - Mejor manejo de errores del backend
 *
 * @param token - Token JWT de autenticación de la API de IA
 * @returns Resultado de la operación con el perfil del usuario si es exitoso
 *
 * @example
 * ```typescript
 * "use client";
 *
 * import { aiGetUserProfileAction } from "@/actions/ai-chat/auth/ai-get-user-profile.action";
 * import { aiTokenManager } from "@/utils/ai-token-manager";
 *
 * const token = aiTokenManager.getToken();
 * if (token) {
 *   const result = await aiGetUserProfileAction(token);
 *   if (result.success && result.data) {
 *     console.log(result.data.username);
 *   }
 * }
 * ```
 */
export async function aiGetUserProfileAction(token: string | null): Promise<AIGetUserProfileActionResult> {
  try {
    // Validar token
    if (!token?.trim()) {
      return {
        success: false,
        error: 'Token de autenticación requerido',
        statusCode: 401,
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

    // Crear adapter con token explícito
    const fetcher = new AuthenticatedAxiosAdapter({
      baseURL: aiUrl,
      bearerToken: token,
    });

    // Ejecutar use case (reutiliza lógica existente)
    const profile = await aiGetUserProfileUseCase(fetcher);

    return {
      success: true,
      data: profile,
    };
  } catch (error: unknown) {
    // Preservar estructura de errores del backend para UI
    const statusCode = getErrorStatus(error);
    const backendMessage = isAxiosHttpError(error)
      ? error.response?.data?.message ?? error.response?.data?.status?.message
      : undefined;

    // Extraer mensaje de error
    let errorMessage = 'Error al obtener el perfil del usuario';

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
