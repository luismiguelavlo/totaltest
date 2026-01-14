"use client";

import React from "react";
import styles from "../SupportPage.module.scss";

// ===== TYPES =====
interface SupportPageButtonProps {
  label: string;
  onClick: () => void;
  variant?: "primary" | "secondary" | "success" | "danger" | "warning";
  size?: "sm" | "md" | "lg";
  disabled?: boolean;
  loading?: boolean;
  icon?: string;
  className?: string;
  ariaLabel?: string;
}

// ===== COMPONENT =====
const SupportPageButton: React.FC<SupportPageButtonProps> = ({
  label,
  onClick,
  variant = "primary",
  size = "md",
  disabled = false,
  loading = false,
  icon,
  className = "",
  ariaLabel
}) => {
  const variantClass = styles[`button${variant.charAt(0).toUpperCase() + variant.slice(1)}`];
  const sizeClass = styles[`button${size.charAt(0).toUpperCase() + size.slice(1)}`];
  const loadingClass = loading ? styles.buttonLoading : "";

  return (
    <button
      className={`${styles.button} ${variantClass} ${sizeClass} ${loadingClass} ${className}`}
      onClick={onClick}
      disabled={disabled || loading}
      type="button"
      aria-label={ariaLabel ?? label}
    >
      {loading && (
        <i className={`pi pi-spin pi-spinner ${styles.buttonSpinner}`} aria-hidden="true" />
      )}
      {icon && !loading && (
        <i className={`${icon} ${styles.buttonIcon}`} aria-hidden="true" />
      )}
      <span className={styles.buttonLabel}>{label}</span>
    </button>
  );
};

SupportPageButton.displayName = "SupportPageButton";

export default SupportPageButton;
