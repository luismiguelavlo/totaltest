/**
 * Interfaces de respuesta (DTOs) para la API de AI Chat
 */

export interface ChatResponseStructure {
  chatId: string;
  chatResponse: {
    role: "assistant";
    content: string;
    timestamp: string;
    taxData?: Record<string, unknown> | null;
  };
}

export type ChatResponseDTO = 
  | ChatResponseStructure
  | string
  | {
      message?: string;
      chatId?: string;
      reply?: string;
    };

export interface ChatHistoryResponseDTO {
  chatId: string;
  createdAt: string;
  messagesHistory: Array<{
    role: "user" | "assistant";
    content: string;
    timestamp: string;
    taxData?: Record<string, unknown> | null;
  }>;
}
