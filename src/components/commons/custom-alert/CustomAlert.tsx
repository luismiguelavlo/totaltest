import React, { useState, useEffect, useCallback } from "react";
import styles from "./CustomAlert.module.scss";
import "animate.css";

interface CustomAlertProps {
  show: boolean;
  message: string;
  title?: string;
  onClose?: () => void;
  autoClose?: boolean;
  autoCloseTime?: number;
  type?: "error" | "success";
}

const CustomAlert: React.FC<CustomAlertProps> = ({
  show,
  message,
  title = "Vigencia en conflicto",
  onClose,
  autoClose = true,
  autoCloseTime = 15000,
  type = "error",
}) => {
  const [isVisible, setIsVisible] = useState(false);
  const [animationClass, setAnimationClass] = useState("animate__fadeIn");

  const handleClose = useCallback(() => {
    setAnimationClass("animate__fadeOut");
    setTimeout(() => {
      setIsVisible(false);
      if (onClose) onClose();
    }, 500); // Reducido a 500ms para la animación de cierre
  }, [onClose]);

  const handleAutoClose = useCallback(() => {
    setAnimationClass("animate__fadeOut");
    setTimeout(() => {
      setIsVisible(false);
      if (onClose) onClose();
    }, 500); // Reducido a 500ms para la animación de cierre
  }, [onClose]);

  useEffect(() => {
    if (show) {
      setIsVisible(true);
      setAnimationClass("animate__fadeIn");

      if (autoClose) {
        const timer = setTimeout(() => {
          handleAutoClose();
        }, autoCloseTime);

        return () => clearTimeout(timer);
      }
    }
  }, [show, autoClose, autoCloseTime, handleAutoClose]);

  const handleOverlayClick = () => {
    // Cerrar cuando se hace clic en el overlay (botón invisible)
    handleClose();
  };

  useEffect(() => {
    // Manejar Escape global para cerrar el alert
    if (isVisible) {
      const handleEscape = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          handleClose();
        }
      };
      document.addEventListener('keydown', handleEscape);
      return () => document.removeEventListener('keydown', handleEscape);
    }
  }, [isVisible, handleClose]);

  if (!isVisible) return null;

  const alertContentClass =
    type === "success" ? styles.alertContentSuccess : styles.alertContent;
  const alertTitleClass =
    type === "success" ? styles.alertTitleSuccess : styles.alertTitle;

  return (
    <div className={styles.alertOverlay}>
      <button
        type="button"
        className={styles.overlayButton}
        onClick={handleOverlayClick}
        aria-label="Cerrar alerta"
      />
      <dialog
        open={isVisible}
        className={`${styles.alertContainer} animate__animated ${animationClass} animate__faster`}
        aria-modal="true"
        aria-labelledby="alert-title"
        aria-describedby="alert-message"
      >
        <div className={alertContentClass}>
          <div className={styles.alertHeader}>
            <div id="alert-title" className={alertTitleClass}>{title}</div>
            <button
              className={styles.closeButton}
              onClick={handleClose}
              aria-label="Cerrar alerta"
            >
              <i className="pi pi-times"></i>
            </button>
          </div>
          <div id="alert-message" className={styles.alertMessage}>{message}</div>
        </div>
      </dialog>
    </div>
  );
};

export default CustomAlert;
