'use server';

import { AuthenticatedAxiosAdapter } from '@/config/http/authenticated-axios.adapter';
import { sendChatMessageUseCase } from '@/core/use-cases/ai-chat/send-chat-message.use-case';
import { ChatResponseEntity, SendChatMessageInput } from '@/core/entities/ai-chat.entity';
import { getErrorStatus, getErrorMessage, isAxiosHttpError } from '@/core/types/error.types';

/**
 * Resultado de la Server Action para enviar mensaje al chat de IA
 */
export interface SendChatMessageActionResult {
  success: boolean;
  data?: ChatResponseEntity;
  error?: string;
  statusCode?: number;
}

/**
 * Server Action para enviar un mensaje al chat de IA
 *
 * Requiere un token JWT válido que se pasa como parámetro desde el cliente.
 * El token se obtiene del `aiTokenManager` en el cliente.
 *
 * Ventajas de usar Server Action:
 * - Se ejecuta en el servidor (más seguro)
 * - No expone detalles de error al cliente
 * - Mejor manejo de errores del backend
 *
 * @param input - Datos del mensaje a enviar
 * @param token - Token JWT de autenticación de la API de IA
 * @returns Resultado de la operación con la respuesta del chat si es exitoso
 *
 * @example
 * ```typescript
 * "use client";
 *
 * import { sendChatMessageAction } from "@/actions/ai-chat/chat/send-chat-message.action";
 * import { aiTokenManager } from "@/utils/ai-token-manager";
 *
 * const token = aiTokenManager.getToken();
 * if (token) {
 *   const result = await sendChatMessageAction(
 *     {
 *       message: "Hola",
 *       chatId: "123",
 *       userId: "user-123",
 *       userName: "John Doe"
 *     },
 *     token
 *   );
 *   if (result.success && result.data) {
 *     console.log(result.data.message);
 *   }
 * }
 * ```
 */
export async function sendChatMessageAction(
  input: SendChatMessageInput,
  token: string | null
): Promise<SendChatMessageActionResult> {
  try {
    // Validar token
    if (!token?.trim()) {
      return {
        success: false,
        error: 'Token de autenticación requerido',
        statusCode: 401,
      };
    }

    // Validar mensaje
    if (!input.message?.trim()) {
      return {
        success: false,
        error: 'El mensaje es requerido',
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
    const response = await sendChatMessageUseCase(fetcher, input);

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
    let errorMessage = 'Error al enviar mensaje al chat';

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
