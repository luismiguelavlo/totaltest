"use client";

import React from "react";
import styles from "../SupportPage.module.scss";

// ===== TYPES =====
interface SupportPageErrorProps {
  title: string;
  message: string;
  details?: string;
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
}

// ===== COMPONENT =====
const SupportPageError: React.FC<SupportPageErrorProps> = ({
  title,
  message,
  details,
  onRetry,
  retryLabel = "Volver al Soporte",
  className = ""
}) => {
  return (
    <div className={`${styles.errorContainer} ${className}`}>
      <div className={styles.errorIcon}>
        <i className="pi pi-exclamation-triangle" aria-hidden="true" />
      </div>
      <h2 className={styles.errorTitle}>{title}</h2>
      <p className={styles.errorMessage}>{message}</p>
      {details && (
        <p className={styles.errorDetails}>{details}</p>
      )}
      {onRetry && (
        <button
          onClick={onRetry}
          className={styles.errorButton}
          type="button"
        >
          {retryLabel}
        </button>
      )}
    </div>
  );
};

SupportPageError.displayName = "SupportPageError";

export default SupportPageError;
