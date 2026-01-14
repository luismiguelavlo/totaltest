import React from "react";
import { AIChatPage } from "./_components/AIChatPage";
import styles from "./page.module.scss";

/**
 * Página del chat de IA
 * 
 * Ruta: /ai-chat
 * Muestra la interfaz completa del chat de inteligencia artificial
 * en pantalla completa.
 * 
 * **Server Component:** Las credenciales ya no se pasan como props.
 * 
 * **Nota:** Tanto las credenciales de IA (AI_USERNAME, AI_PASSWORD) como las de SCI (UAPI, PAPI)
 * ya no se pasan como props. El componente cliente usa Server Actions que obtienen las credenciales
 * directamente del servidor, manteniéndolas más seguras:
 * - `aiLoginAction` para autenticación de IA
 * - `getTokenAction` para autenticación de SCI (checkout)
 */
export default function AIChatPageRoute() {
  return (
    <div className={styles.pageContainer}>
      <AIChatPage
        username="" // Ya no se usa - el cliente usa aiLoginAction
        password="" // Ya no se usa - el cliente usa aiLoginAction
        sciUsername="" // Ya no se usa - el cliente usa getTokenAction
        sciPassword="" // Ya no se usa - el cliente usa getTokenAction
      />
    </div>
  );
}

