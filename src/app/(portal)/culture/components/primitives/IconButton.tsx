import React from "react";
import { IconButtonClickable } from "./IconButtonClickable";

interface IconButtonProps {
  ariaLabel: string;
  onClick?: () => void;
  className?: string;
  icon?: string;
}

/**
 * Server Component base para IconButton.
 * Si onClick está presente, usa IconButtonClickable (Client Component).
 * Si no, renderiza un span (no interactivo) como Server Component.
 */
export const IconButton: React.FC<IconButtonProps> = ({ 
  ariaLabel, 
  onClick, 
  className = "", 
  icon = "pi pi-filter-fill" 
}) => {
  // Si tiene onClick, usar el wrapper Client Component
  if (onClick) {
    return (
      <IconButtonClickable 
        ariaLabel={ariaLabel} 
        className={className} 
        icon={icon}
        onClick={onClick}
      />
    );
  }

  // Si no tiene onClick, renderizar como Server Component (no interactivo)
  return (
    <span className={className} aria-label={ariaLabel}>
      <i className={icon} aria-hidden="true" />
    </span>
  );
};


