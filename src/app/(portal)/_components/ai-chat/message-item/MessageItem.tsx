"use client";

import React from "react";
import { motion } from "framer-motion";
import type { ChatMessage } from "@/types/ai-chat.types";
import { MessageWidgets } from "./MessageWidgets";
import styles from "../shared/styles.module.scss";

/**
 * Props del componente MessageItem
 */
export interface MessageItemProps {
  message: ChatMessage;
}

/**
 * Componente visual para renderizar un mensaje en el chat
 * 
 * Diseño inspirado en ai-chatbot con:
 * - Animaciones suaves con Framer Motion
 * - Mensajes del usuario con fondo azul y esquinas redondeadas
 * - Mensajes del asistente sin fondo, solo texto
 * - Iconos pequeños con ring border
 * 
 * @param message - Objeto del mensaje a renderizar
 * 
 * @example
 * ```tsx
 * <MessageItem message={{
 *   id: "1",
 *   role: "user",
 *   content: "Hola",
 *   timestamp: new Date()
 * }} />
 * ```
 */
export const MessageItem: React.FC<MessageItemProps> = React.memo(({ message }) => {
  const isUser = message.role === "user";

  return (
    <div className={styles.messageItemContainer}>
    <motion.div
      className={`${styles.messageWrapper} ${
        isUser ? styles.messageUser : styles.messageAssistant
      }`}
      animate={{ opacity: 1, y: 0 }}
      initial={{ opacity: 0, y: 20 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ 
        duration: 0.3,
        ease: "easeOut"
      }}
    >
      {!isUser && (
        <div className={styles.assistantIcon}>
          <svg
            height="14"
            strokeLinejoin="round"
            viewBox="0 0 16 16"
            width="14"
            fill="currentColor"
          >
            <path
              d="M2.5 0.5V0H3.5V0.5C3.5 1.60457 4.39543 2.5 5.5 2.5H6V3V3.5H5.5C4.39543 3.5 3.5 4.39543 3.5 5.5V6H3H2.5V5.5C2.5 4.39543 1.60457 3.5 0.5 3.5H0V3V2.5H0.5C1.60457 2.5 2.5 1.60457 2.5 0.5Z"
              fill="currentColor"
            />
            <path
              d="M14.5 4.5V5H13.5V4.5C13.5 3.94772 13.0523 3.5 12.5 3.5H12V3V2.5H12.5C13.0523 2.5 13.5 2.05228 13.5 1.5V1H14H14.5V1.5C14.5 2.05228 14.9477 2.5 15.5 2.5H16V3V3.5H15.5C14.9477 3.5 14.5 3.94772 14.5 4.5Z"
              fill="currentColor"
            />
            <path
              d="M8.40706 4.92939L8.5 4H9.5L9.59294 4.92939C9.82973 7.29734 11.7027 9.17027 14.0706 9.40706L15 9.5V10.5L14.0706 10.5929C11.7027 10.8297 9.82973 12.7027 9.59294 15.0706L9.5 16H8.5L8.40706 15.0706C8.17027 12.7027 6.29734 10.8297 3.92939 10.5929L3 10.5V9.5L3.92939 9.40706C6.29734 9.17027 8.17027 7.29734 8.40706 4.92939Z"
              fill="currentColor"
            />
          </svg>
        </div>
      )}

      <div
        className={`${styles.messageBubble} ${
          isUser ? styles.messageBubbleUser : styles.messageBubbleAssistant
        }`}
      >
        {message.content && (
          <p className={styles.messageContent}>{message.content}</p>
        )}
        {!isUser && message.widgets && message.widgets.length > 0 && (
          <MessageWidgets widgets={message.widgets} />
        )}
      </div>

      {isUser && (
        <div className={styles.userIcon}>
          <svg
            height="16"
            strokeLinejoin="round"
            viewBox="0 0 16 16"
            width="16"
            fill="currentColor"
          >
            <path
              clipRule="evenodd"
              d="M7.75 0C5.95507 0 4.5 1.45507 4.5 3.25V3.75C4.5 5.54493 5.95507 7 7.75 7H8.25C10.0449 7 11.5 5.54493 11.5 3.75V3.25C11.5 1.45507 10.0449 0 8.25 0H7.75ZM6 3.25C6 2.2835 6.7835 1.5 7.75 1.5H8.25C9.2165 1.5 10 2.2835 10 3.25V3.75C10 4.7165 9.2165 5.5 8.25 5.5H7.75C6.7835 5.5 6 4.7165 6 3.75V3.25ZM2.5 14.5V13.1709C3.31958 11.5377 4.99308 10.5 6.82945 10.5H9.17055C11.0069 10.5 12.6804 11.5377 13.5 13.1709V14.5H2.5ZM6.82945 9C4.35483 9 2.10604 10.4388 1.06903 12.6857L1 12.8353V13V15.25V16H1.75H14.25H15V15.25V13V12.8353L14.931 12.6857C13.894 10.4388 11.6452 9 9.17055 9H6.82945Z"
              fill="currentColor"
              fillRule="evenodd"
            />
          </svg>
        </div>
      )}
    </motion.div>
    </div>
  );
});

MessageItem.displayName = "MessageItem";
