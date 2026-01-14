/**
 * Exportaciones públicas del módulo de chat de IA
 *
 * Este archivo centraliza todas las exportaciones del módulo,
 * facilitando los imports desde otros módulos.
 *
 * NOTA:
 * - AIChatPage está en ai-chat/_components/AIChatPage/ porque es específico de esa página.
 * - Tipos y constantes están en src/types/ y src/app/lib/constants/ respectivamente.
 * - AIChatSheet fue eliminado porque no se estaba usando (se usa AIChatPage en su lugar).
 */

// Componentes reutilizables
export { MessageItem } from "./message-item";
export { ChatInput } from "./chat-input";
export { Greeting } from "./greeting";
export { ThinkingMessage } from "./thinking-message";
export { SuggestedActions } from "./suggested-actions";

// Widgets
// Solo se exporta TaxesWidget (los otros widgets no se usan)

// Tipos (re-exportados desde ubicaciones globales)
export type { ChatMessage, ChatWidgetUnion } from "@/types/ai-chat.types";

