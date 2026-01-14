'use server';

import { AuthenticatedAxiosAdapter } from '@/config/http/authenticated-axios.adapter';
import { getChatHistoryUseCase } from '@/core/use-cases/ai-chat/get-chat-history.use-case';
import { ChatHistoryEntity } from '@/core/entities/ai-chat.entity';
import { getErrorStatus, getErrorMessage, isAxiosHttpError } from '@/core/types/error.types';

/**
 * Resultado de la Server Action para obtener historial de chat
 */
export interface GetChatHistoryActionResult {
  success: boolean;
  data?: ChatHistoryEntity;
  error?: string;
  statusCode?: number;
}

/**
 * Server Action para obtener el historial completo de una sesión de chat
 *
 * Requiere un token JWT válido que se pasa como parámetro desde el cliente.
 * El token se obtiene del `aiTokenManager` en el cliente.
 *
 * Ventajas de usar Server Action:
 * - Se ejecuta en el servidor (más seguro)
 * - No expone detalles de error al cliente
 * - Mejor manejo de errores del backend
 *
 * @param chatId - ID único (UUID) de la sesión de chat
 * @param token - Token JWT de autenticación de la API de IA
 * @returns Resultado de la operación con el historial del chat si es exitoso
 *
 * @example
 * ```typescript
 * "use client";
 *
 * import { getChatHistoryAction } from "@/actions/ai-chat/chat/get-chat-history.action";
 * import { aiTokenManager } from "@/utils/ai-token-manager";
 *
 * const token = aiTokenManager.getToken();
 * if (token) {
 *   const result = await getChatHistoryAction("123e4567-e89b-12d3-a456-426614174000", token);
 *   if (result.success && result.data) {
 *     console.log(result.data.messages);
 *   }
 * }
 * ```
 */
export async function getChatHistoryAction(chatId: string, token: string | null): Promise<GetChatHistoryActionResult> {
  try {
    // Validar token
    if (!token?.trim()) {
      return {
        success: false,
        error: 'Token de autenticación requerido',
        statusCode: 401,
      };
    }

    // Validar chatId
    if (!chatId?.trim()) {
      return {
        success: false,
        error: 'El ID del chat es requerido',
        statusCode: 400,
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
    const history = await getChatHistoryUseCase(fetcher, chatId);

    return {
      success: true,
      data: history,
    };
  } catch (error: unknown) {
    // Preservar estructura de errores del backend para UI
    const statusCode = getErrorStatus(error);
    const backendMessage = isAxiosHttpError(error)
      ? error.response?.data?.message ?? error.response?.data?.status?.message
      : undefined;

    // Extraer mensaje de error
    let errorMessage = 'Error al obtener el historial del chat';

    // Manejar error 404 específicamente
    if (statusCode === 404) {
      errorMessage = 'Chat no encontrado o ha expirado';
    } else if (backendMessage) {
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
