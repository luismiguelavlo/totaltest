"use client";
import React from "react";
import styles from "./AuthLoadingOverlay.module.scss";

/**
 * Componente de overlay de carga para autenticación
 * 
 * Muestra un GIF centrado con fondo borroso mientras se verifica
 * el estado de autenticación y se decide la redirección.
 */
export const AuthLoadingOverlay: React.FC = () => {
  return (
    <div className={styles.overlay}>
      <div className={styles.mask} />
      <div className={styles.content}>
        <img 
          src="/imgs/Diseño logo.gif" 
          alt="Cargando..." 
          className={styles.logo}
        />
      </div>
    </div>
  );
};

