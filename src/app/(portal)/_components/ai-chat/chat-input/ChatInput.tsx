"use client";

import React, { RefObject, useEffect } from "react";
import { InputTextarea } from "primereact/inputtextarea";
import { Button } from "primereact/button";
import styles from "../shared/styles.module.scss";

/**
 * Props del componente ChatInput
 */
export interface ChatInputProps {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  onKeyDown: (e: React.KeyboardEvent<HTMLTextAreaElement>) => void;
  disabled?: boolean;
  inputRef?: RefObject<HTMLTextAreaElement | null>;
}

/**
 * Componente visual del input del chat
 * 
 * Proporciona un área de texto con botón de envío
 * y manejo de teclado (Enter para enviar, Shift+Enter para nueva línea).
 * 
 * @param value - Valor del input
 * @param onChange - Callback cuando cambia el valor
 * @param onSend - Callback cuando se envía el mensaje
 * @param onKeyDown - Callback para eventos de teclado
 * @param disabled - Si el input está deshabilitado
 * @param inputRef - Referencia al textarea
 * 
 * @example
 * ```tsx
 * <ChatInput
 *   value={input}
 *   onChange={setInput}
 *   onSend={handleSend}
 *   onKeyDown={handleKeyDown}
 *   disabled={isTyping}
 * />
 * ```
 */
export const ChatInput: React.FC<ChatInputProps> = ({
  value,
  onChange,
  onSend,
  onKeyDown,
  disabled = false,
  inputRef,
}) => {
  const minHeight = 48;
  const maxHeight = 164;

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    onChange(e.target.value);
    
    // Auto-resize
    if (inputRef?.current) {
      inputRef.current.style.height = "auto";
      const newHeight = Math.min(
        inputRef.current.scrollHeight,
        maxHeight
      );
      inputRef.current.style.height = `${Math.max(newHeight, minHeight)}px`;
    }
  };

  useEffect(() => {
    if (inputRef?.current && value === "") {
      inputRef.current.style.height = `${minHeight}px`;
    }
  }, [value, inputRef]);

  const canSend = value.trim().length > 0 && !disabled;

  return (
    <div className={styles.inputContainer}>
      <form
        className={styles.inputForm}
        onSubmit={(e) => {
          e.preventDefault();
          if (canSend) {
            onSend();
          }
        }}
      >
        <div className={styles.inputWrapper}>
          <InputTextarea
            ref={inputRef}
            value={value}
            onChange={handleInputChange}
            onKeyDown={onKeyDown}
            placeholder="¿Qué te gustaría saber?"
            disabled={disabled}
            rows={1}
            className={styles.textarea}
            aria-label="Mensaje de chat"
            style={{ minHeight: `${minHeight}px`, maxHeight: `${maxHeight}px` }}
          />
          <Button
            icon={disabled ? "pi pi-spin pi-spinner" : "pi pi-send"}
            className={`p-button-primary ${styles.sendButton}`}
            onClick={onSend}
            disabled={!canSend}
            type="submit"
            rounded
            aria-label="Enviar mensaje"
          />
        </div>
      </form>
    </div>
  );
};

