"use client";

import React from "react";
import { motion } from "framer-motion";
import { Button } from "primereact/button";
import styles from "../shared/styles.module.scss";

/**
 * Props del componente SuggestedActions
 */
export interface SuggestedActionsProps {
  /**
   * Callback cuando se selecciona una sugerencia
   */
  onSelect: (suggestion: string) => void;
  /**
   * Si las acciones están deshabilitadas
   */
  disabled?: boolean;
}

/**
 * Mensajes frecuentes predefinidos (inspirados en ai-chatbot)
 */
const SUGGESTED_ACTIONS = [
  "¿Cómo puedo pagar mis impuestos?",
  "¿Qué documentos necesito para mi vehículo?",
  "Consulta sobre validaciones pendientes",
  "Ayuda con el proceso de pago",
] as const;

/**
 * Componente de mensajes frecuentes (sugerencias)
 * 
 * Muestra botones con mensajes predefinidos que el usuario puede seleccionar
 * para iniciar rápidamente una conversación. Incluye animaciones suaves.
 * 
 * @param onSelect - Callback cuando se selecciona una sugerencia
 * @param disabled - Si las acciones están deshabilitadas
 * 
 * @example
 * ```tsx
 * <SuggestedActions 
 *   onSelect={(suggestion) => handleMessage(suggestion)} 
 *   disabled={isTyping}
 * />
 * ```
 */
export const SuggestedActions: React.FC<SuggestedActionsProps> = ({
  onSelect,
  disabled = false,
}) => {
  const handleClick = (suggestion: string) => {
    if (!disabled) {
      onSelect(suggestion);
    }
  };

  return (
    <div className={styles.suggestedActionsContainer}>
     
        {SUGGESTED_ACTIONS.map((suggestion, index) => (
          <motion.div
            key={suggestion}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{
              delay: 0.1 * index,
              duration: 0.3,
              ease: "easeOut",
            }}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <Button
              label={suggestion}
              onClick={() => handleClick(suggestion)}
              disabled={disabled}
              className={styles.suggestedActionButton}
              outlined
              aria-label={`Enviar mensaje: ${suggestion}`}
              style={{ whiteSpace: "normal", wordWrap: "break-word" }}
            />
          </motion.div>
        ))}
      
    </div>
  );
};

