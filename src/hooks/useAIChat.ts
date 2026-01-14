/**
 * Custom Hook para el chat de IA
 * 
 * Hook simplificado que maneja el estado básico del chat.
 * La lógica de simulación de respuestas está en el componente
 * para facilitar su reemplazo con llamadas a API real.
 * 
 * @module Hooks
 * @since 1.0.0
 */

import { useState, useCallback } from "react";
import type { ChatMessage } from "@/types/ai-chat.types";

/**
 * Hook simplificado para manejar el estado básico del chat
 * 
 * Proporciona:
 * - Estado de mensajes, input y typing
 * - Funciones básicas para manejar el input
 * 
 * NOTA: La lógica de respuestas del asistente está en el componente
 * para facilitar su reemplazo con llamadas a API real.
 * 
 * @returns Objeto con estado y funciones básicas del chat
 */
export const useAIChat = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);

  /**
   * Maneja el cambio en el input
   */
  const handleInputChange = useCallback((value: string) => {
    setInput(value);
  }, []);

  /**
   * Resetea el input
   */
  const resetInput = useCallback(() => {
    setInput("");
  }, []);

  return {
    messages,
    input,
    isTyping,
    setMessages,
    setIsTyping,
    handleInputChange,
    resetInput,
  };
};
