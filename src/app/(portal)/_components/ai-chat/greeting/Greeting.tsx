"use client";

import React from "react";
import { motion } from "framer-motion";
import styles from "../shared/styles.module.scss";

/**
 * Componente de bienvenida del chat
 * 
 * Muestra un mensaje de bienvenida animado cuando el chat está vacío,
 * con animaciones más sofisticadas inspiradas en ai-chatbot.
 * 
 * @example
 * ```tsx
 * <Greeting />
 * ```
 */
export const Greeting: React.FC = () => {
  return (
    <motion.div
      className={styles.greeting}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, y: 10 }}
      transition={{ duration: 0.5 }}
    >
      <motion.div
        className={styles.greetingTitle}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 10 }}
        initial={{ opacity: 0, y: 10 }}
        transition={{ delay: 0.5, duration: 0.3, ease: "easeOut" }}
      >
        ¡Hola! 👋
      </motion.div>
      <motion.div
        className={styles.greetingSubtitle}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 10 }}
        initial={{ opacity: 0, y: 10 }}
        transition={{ delay: 0.6, duration: 0.3, ease: "easeOut" }}
      >
        ¿En qué puedo ayudarte hoy?
      </motion.div>
    </motion.div>
  );
};

