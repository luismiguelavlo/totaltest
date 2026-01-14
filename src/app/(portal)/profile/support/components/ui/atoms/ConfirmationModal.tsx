import React from "react";
import { Dialog } from "primereact/dialog";
import styles from "./ConfirmationModal.module.scss";

interface ConfirmationModalProps {
  visible: boolean;
  onHide: () => void;
  onConfirm: () => void;
  onCancel: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  loading?: boolean;
}

export const ConfirmationModal: React.FC<ConfirmationModalProps> = ({
  visible,
  onHide,
  onConfirm,
  onCancel,
  title,
  message,
  confirmLabel = "Finalizar ticket",
  cancelLabel = "Cancelar",
  loading = false,
}) => {
  const handleConfirm = () => {
    onConfirm();
  };

  const handleCancel = () => {
    onCancel();
  };

  return (
    <Dialog
      visible={visible}
      onHide={onHide}
      modal
      closable={false}
      draggable={false}
      resizable={false}
      className={styles.confirmationModal}
      contentClassName={styles.modalContent}
      headerClassName={styles.modalHeader}
      style={{ width: "408px", maxWidth: "800px" }}
    >
      <div className={styles.modalBody}>
        <h2 className="dialogTitle">{title}</h2>
        <p className="dialogSubtitle">{message}</p>
        
        <div className={styles.buttonContainer}>
          <button
            className={`p-button p-button-primary`}
            onClick={handleConfirm}
            disabled={loading}
            type="button"
          >
        <span>{loading ? "Finalizando..." : confirmLabel}</span>    
          </button>
          
          <button
            className={`p-button p-button-secondary `}
            onClick={handleCancel}
            disabled={loading}
            type="button"
          >
            <span>{cancelLabel}</span>
          </button>
        </div>
      </div>
    </Dialog>
  );
};

ConfirmationModal.displayName = "ConfirmationModal";
