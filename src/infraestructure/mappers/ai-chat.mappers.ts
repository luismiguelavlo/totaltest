/**
 * Mappers para transformar DTOs de infraestructura a entidades de dominio
 */

import type { ChatResponseEntity, ChatHistoryEntity } from "@/core/entities/ai-chat.entity";
import type { ChatResponseDTO, ChatHistoryResponseDTO } from "@/infraestructure/interfaces/ai-chat-response.interface";

export const mapChatResponseDTOToEntity = (
  dto: ChatResponseDTO,
  chatId?: string
): ChatResponseEntity => {
  if (typeof dto === "string") {
    return {
      chatId: chatId ?? `chat-${Date.now()}`,
      message: dto,
      timestamp: new Date(),
    };
  }

  if (typeof dto === "object" && dto !== null) {
    if ("chatResponse" in dto && typeof dto.chatResponse === "object" && dto.chatResponse !== null) {
      const chatResponseObj = dto.chatResponse as { content: string; timestamp: string; taxData?: unknown };
      const dtoWithChatId = dto as { chatId?: string };
      
      // Verificar que taxData sea un objeto con index signature
      const taxData = chatResponseObj.taxData && 
        typeof chatResponseObj.taxData === 'object' && 
        !Array.isArray(chatResponseObj.taxData)
        ? (chatResponseObj.taxData as Record<string, unknown>)
        : null;
      
      return {
        chatId: dtoWithChatId.chatId ?? chatId ?? `chat-${Date.now()}`,
        message: chatResponseObj.content,
        timestamp: new Date(chatResponseObj.timestamp),
        taxData,
      };
    }

    const message = (dto as any).message ?? (dto as any).reply ?? "";
    const responseChatId = (dto as any).chatId ?? chatId ?? `chat-${Date.now()}`;
    
    return {
      chatId: responseChatId,
      message,
      timestamp: new Date(),
    };
  }

  return {
    chatId: chatId ?? `chat-${Date.now()}`,
    message: String(dto),
    timestamp: new Date(),
  };
};

/**
 * Mapea el DTO de historial de chat a entidad de dominio
 */
export const mapChatHistoryDTOToEntity = (
  dto: ChatHistoryResponseDTO
): ChatHistoryEntity => {
  return {
    chatId: dto.chatId,
    messages: dto.messagesHistory.map((msg) => ({
      role: msg.role,
      content: msg.content,
      timestamp: new Date(msg.timestamp),
    })),
    messagesWithTaxData: dto.messagesHistory.map((msg) => ({
      role: msg.role,
      content: msg.content,
      timestamp: new Date(msg.timestamp),
      taxData: msg.taxData ?? null,
    })),
    createdAt: new Date(dto.createdAt),
    updatedAt: undefined,
  };
};

