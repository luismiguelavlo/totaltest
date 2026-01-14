import React from "react";
import styles from "../SupportPage.module.scss";

// ===== TYPES =====
interface SupportPageDividerProps {
  className?: string;
  variant?: "default" | "thick" | "dashed";
  spacing?: "small" | "medium" | "large";
}

// ===== COMPONENT =====
export const SupportPageDivider: React.FC<SupportPageDividerProps> = ({
  className = "",
  variant = "default",
  spacing = "medium"
}) => {
  const variantClass = styles[`divider${variant.charAt(0).toUpperCase() + variant.slice(1)}`];
  const spacingClass = styles[`dividerSpacing${spacing.charAt(0).toUpperCase() + spacing.slice(1)}`];

  return (
    <div 
      className={`${styles.divider} ${variantClass} ${spacingClass} ${className}`}
      aria-hidden="true"
    />
  );
};

SupportPageDivider.displayName = "SupportPageDivider";
