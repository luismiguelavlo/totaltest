/**
 * Entidades de dominio para el módulo de AI Chat
 */

export interface SendChatMessageInput {
  message: string;
  chatId?: string | null;
  userId?: string | null;
  userName?: string | null;
}

export interface ChatResponseEntity {
  chatId: string;
  message: string;
  timestamp: Date;
  taxData?: Record<string, unknown> | null;
}

export interface ChatHistoryEntity {
  chatId: string;
  messages: Array<{
    role: "user" | "assistant";
    content: string;
    timestamp: Date;
  }>;
  messagesWithTaxData?: Array<{
    role: "user" | "assistant";
    content: string;
    timestamp: Date;
    taxData?: Record<string, unknown> | null;
  }>;
  createdAt: Date;
  updatedAt?: Date;
}
