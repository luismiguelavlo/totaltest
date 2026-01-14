/**
 * Caso de uso: Obtener historial de chat
 *
 * Este caso de uso recupera el historial completo de una sesión de chat
 * por su ID.
 *
 * @module UseCases
 * @since 1.0.0
 */

import { HttpAdapter } from '@/config/http/http.adapter';
import { ChatHistoryEntity } from '@/core/entities/ai-chat.entity';
import {
  AppError,
  AuthenticationError,
  NotFoundError,
  RequestCancelledError,
  isAxiosHttpError,
} from '@/core/types/error.types';
import { ChatHistoryResponseDTO } from '@/infraestructure/interfaces/ai-chat-response.interface';
import { mapChatHistoryDTOToEntity } from '@/infraestructure/mappers/ai-chat.mappers';
import axios from 'axios';
import { logErrorToExternalService } from '@/utils/error-logger';

/**
 * Obtiene el historial completo de una sesión de chat
 *
 * Realiza una petición GET al endpoint `/api/chat/{chat_id}` para obtener
 * todos los mensajes de una conversación específica.
 *
 * @param fetcher - Adapter HTTP inyectado (cumple con `HttpAdapter`)
 * @param chatId - ID único (UUID) de la sesión de chat
 * @returns Entidad `ChatHistoryEntity` con el historial completo
 * @throws {Error} Cuando el servidor responde 404 (sesión no encontrada),
 *                 401 (no autenticado), 400 (chat_id inválido) o error de red
 *
 * @example
 * ```typescript
 * import { totalAIFetcher } from "@/config/total-ai.adapter";
 * import { getChatHistoryUseCase } from "@/core/use-cases/ai-chat/get-chat-history.use-case";
 *
 * try {
 *   const history = await getChatHistoryUseCase(
 *     totalAIFetcher,
 *     "123e4567-e89b-12d3-a456-426614174000"
 *   );
 *   console.log(history.messages); // Array de mensajes
 *   console.log(history.createdAt); // Fecha de creación
 * } catch (error) {
 *   if (error.message.includes("404")) {
 *     console.error("Chat no encontrado");
 *   } else {
 *     console.error("Error al obtener historial:", error);
 *   }
 * }
 * ```
 *
 * @remarks
 * Este caso de uso requiere autenticación. El token JWT debe estar
 * incluido en el header Authorization de la petición HTTP.
 *
 * La API retorna un error 404 si la sesión no existe o ha expirado.
 */
export const getChatHistoryUseCase = async (fetcher: HttpAdapter, chatId: string): Promise<ChatHistoryEntity> => {
  try {
    // Usar el fetcher directamente - el adapter usa URL directa tanto en cliente como servidor
    // El adapter agrega automáticamente el token JWT.
    const dto: ChatHistoryResponseDTO = await fetcher.get<ChatHistoryResponseDTO>(`/iachat/chat/${chatId}`);

    // Mapear el DTO a entidad de dominio
    const entity = mapChatHistoryDTOToEntity(dto);
    return entity;
  } catch (error: unknown) {
    if (axios.isCancel(error)) {
      throw new RequestCancelledError();
    }

    if (isAxiosHttpError(error) && error.response?.status === 401) {
      throw new AuthenticationError();
    }

    if (isAxiosHttpError(error) && error.response?.status === 404) {
      throw new NotFoundError('Chat no encontrado o ha expirado');
    }

    // Enviar error al endpoint de logging externo (fire-and-forget)
    logErrorToExternalService(
      error,
      'GetChatHistoryUseCase',
      'getChatHistory',
      'Error al obtener historial de chat [flat 4]'
    );

    throw new AppError(
      isAxiosHttpError(error) ? error.response?.data?.message ?? 'Error desconocido' : 'Error desconocido',
      isAxiosHttpError(error) ? error.response?.status ?? 500 : 500
    );
  }
};
