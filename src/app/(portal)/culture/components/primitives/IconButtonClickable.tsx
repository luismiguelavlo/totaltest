"use client";

import React from "react";

interface IconButtonClickableProps {
  ariaLabel: string;
  onClick: () => void;
  className?: string;
  icon?: string;
}

/**
 * Client Component wrapper para IconButton cuando necesita onClick.
 * Este componente maneja la interacción del usuario.
 */
export const IconButtonClickable: React.FC<IconButtonClickableProps> = ({ 
  ariaLabel, 
  onClick, 
  className = "", 
  icon = "pi pi-filter-fill" 
}) => {
  const handleClick = () => {
    onClick();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onClick();
    }
  };

  return (
    <button 
      type="button" 
      aria-label={ariaLabel} 
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      className={className}
    >
      <i className={icon} />
    </button>
  );
};

