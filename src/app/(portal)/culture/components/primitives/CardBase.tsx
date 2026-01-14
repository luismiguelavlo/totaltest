import React from "react";
import { Card } from "primereact/card";
import { CardBaseClickable } from "./CardBaseClickable";

interface CardBaseProps {
  children: React.ReactNode;
  ariaLabel: string;
  className?: string;
  onClick?: () => void;
}

/**
 * Server Component base para CardBase.
 * Si onClick está presente, usa CardBaseClickable (Client Component).
 * Si no, renderiza directamente como Server Component.
 */
export const CardBase: React.FC<CardBaseProps> = ({ children, ariaLabel, className = "", onClick }) => {
  // Si tiene onClick, usar el wrapper Client Component
  if (onClick) {
    return (
      <CardBaseClickable ariaLabel={ariaLabel} className={className} onClick={onClick}>
        {children}
      </CardBaseClickable>
    );
  }

  // Si no tiene onClick, renderizar como Server Component
  return (
    <article aria-label={ariaLabel}>
      <Card className={className}>
        {children}
      </Card>
    </article>
  );
};


