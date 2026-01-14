"use client";

import React from "react";
import styles from "./EmptyState.module.scss";

interface EmptyStateProps {
  title?: string;
  svgSrc?: string;
  svgAlt?: string;
}

/**
 * Componente para mostrar el estado vacío cuando no hay tarjetas registradas
 * Muestra un mensaje y un ícono ilustrativo
 */
const EmptyState: React.FC<EmptyStateProps> = ({
  title = "No tienes tarjetas registradas",
  svgSrc = "/imgs/tarjetas.svg",
  svgAlt = "Tarjeta de crédito"
}) => {
  return (
    <div className={styles.emptyState}>
      {/* SVG de tarjeta de crédito */}
      <img 
        src={svgSrc}
        alt={svgAlt}
        className={styles.emptySvg}
      />
      
      {/* Título */}
      <h3 className="emptyTitle">{title}</h3>
    </div>
  );
};

export default EmptyState;
