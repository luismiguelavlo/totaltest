"use client";

import React from "react";
import { Card } from "primereact/card";

interface CardBaseClickableProps {
  children: React.ReactNode;
  ariaLabel: string;
  className?: string;
  onClick: () => void;
}

/**
 * Client Component wrapper para CardBase cuando necesita onClick.
 * Este componente maneja la interacción del usuario.
 */
export const CardBaseClickable: React.FC<CardBaseClickableProps> = ({ 
  children, 
  ariaLabel, 
  className = "", 
  onClick 
}) => {
  return (
    <button
      type="button"
      className={className}
      aria-label={ariaLabel}
      onClick={onClick}
      style={{
        background: "none",
        border: "none",
        padding: 0,
        cursor: "pointer",
        width: "100%",
        textAlign: "left",
      }}
    >
      <Card>
        {children}
      </Card>
    </button>
  );
};

