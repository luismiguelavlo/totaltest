import React from "react";
import { Dialog } from "primereact/dialog";
import { ReservationCard } from "../reservation-card";
import styles from "./ConfirmationDialog.module.scss";

export interface ConfirmationDialogProps {
  visible: boolean;
  onHide: () => void;
  title: string;
  subtitle: string;
  content?: React.ReactNode;
  acceptButtonText: string;
  cancelButtonText: string;
  onAccept: () => void;
  onCancel: () => void;
  selectedDay?: string;
  selectedTime?: string;
  sede?: string;
  reserva?: string;
  motivo?: string;
  reverseButtons?: boolean; // Nueva prop para invertir el orden
}

export const ConfirmationDialog: React.FC<ConfirmationDialogProps> = ({
  visible,
  onHide,
  title,
  subtitle,
  content,
  acceptButtonText,
  cancelButtonText,
  onAccept,
  onCancel,
  selectedDay,
  selectedTime,
  sede,
  reserva,
  motivo,
  reverseButtons = false,
}) => {
  return (
    <Dialog
      visible={visible}
      onHide={onHide}
      modal
      closable={false}
      className={styles.dialog}
      contentClassName={styles.dialogContent}
      headerClassName={styles.dialogHeader}
    >
      <div className={styles.dialogContainer}>
        <h2 className={styles.title}>{title}</h2>
        <p className={styles.subtitle}>{subtitle}</p>
        
        <ReservationCard
          selectedDay={selectedDay}
          selectedTime={selectedTime}
          sede={sede}
          reserva={reserva}
          motivo={motivo}
          showHeader={true}
        />
        
        {content}
        
        <div className={styles.buttonContainer}>
          {reverseButtons ? (
            <>
              <button 
                className={styles.primaryButton}
                onClick={onCancel}
              >
                <span className={styles.buttonText}>{cancelButtonText}</span>
              </button>
              
              <button 
                className={styles.secondaryButton}
                onClick={onAccept}
              >
                <span className={styles.buttonTextCancel}>{acceptButtonText}</span>
              </button>
            </>
          ) : (
            <>
              <button 
                className={styles.acceptButton}
                onClick={onAccept}
              >
                <span className={styles.buttonText}>{acceptButtonText}</span>
              </button>
              
              <button 
                className={styles.cancelButton}
                onClick={onCancel}
              >
                <span className={styles.buttonTextCancel}>{cancelButtonText}</span>
              </button>
            </>
          )}
        </div>
      </div>
    </Dialog>
  );
};
