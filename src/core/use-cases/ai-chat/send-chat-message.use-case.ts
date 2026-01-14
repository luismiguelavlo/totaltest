/**
 * Caso de uso: Enviar mensaje al chat de IA
 */

import { HttpAdapter } from '@/config/http/http.adapter';
import { ChatResponseEntity, SendChatMessageInput } from '@/core/entities/ai-chat.entity';
import { AppError, AuthenticationError, RequestCancelledError, isAxiosHttpError } from '@/core/types/error.types';
import { ChatResponseDTO } from '@/infraestructure/interfaces/ai-chat-response.interface';
import { mapChatResponseDTOToEntity } from '@/infraestructure/mappers/ai-chat.mappers';
import axios from 'axios';
import { logErrorToExternalService } from '@/utils/error-logger';

export const sendChatMessageUseCase = async (
  fetcher: HttpAdapter,
  input: SendChatMessageInput
): Promise<ChatResponseEntity> => {
  try {
    // Usar el fetcher directamente - el adapter usa URL directa tanto en cliente como servidor
    // El adapter agrega automáticamente el token JWT.
    const requestBody: Record<string, string | null> = {};
    requestBody.message = input.message;
    requestBody.chatId = input.chatId ?? null;
    requestBody.userId = input.userId ?? null;
    requestBody.userName = input.userName ?? null;

    const dto: ChatResponseDTO = await fetcher.post<ChatResponseDTO>(
      "/iachat/chat",
      requestBody as unknown as Record<string, unknown>
    );

    const entity = mapChatResponseDTOToEntity(dto, input.chatId ?? undefined);
    return entity;
  } catch (error: unknown) {
    if (axios.isCancel(error)) {
      throw new RequestCancelledError();
    }

    if (isAxiosHttpError(error) && error.response?.status === 401) {
      throw new AuthenticationError();
    }

    // Enviar error al endpoint de logging externo (fire-and-forget)
    logErrorToExternalService(
      error,
      'SendChatMessageUseCase',
      'sendChatMessage',
      'Error al enviar mensaje al chat de IA [flat 5]'
    );

    throw new AppError(
      isAxiosHttpError(error)
        ? error.response?.data?.message ?? 'Error desconocido'
        : 'Error desconocido',
      isAxiosHttpError(error)
        ? error.response?.status ?? 500
        : 500
    );
  }
};
