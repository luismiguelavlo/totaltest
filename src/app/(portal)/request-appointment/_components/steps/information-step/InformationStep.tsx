import React from "react";
import styles from "./InformationStep.module.scss";

export const InformationStep: React.FC = () => {
  return (
    <div className={styles.stepContent}>
      <h2 className={styles.stepTitle}>Aclaración de reservación de turnos</h2>
      
      <div className={styles.infoContainer}>
        <div className={styles.infoItem}>
          <i className="pi pi-exclamation-circle" style={{ color: 'var(--Main-3, #1BECF5)' }}></i>
          <span className={styles.infoText}>
            Las reservas deberán ser confirmada 30 min antes de la hora seleccionada, de lo contrario la reservación será liberada.
          </span>
        </div>
        
        <div className={styles.infoItem}>
          <i className="pi pi-exclamation-circle" style={{ color: 'var(--Main-3, #1BECF5)' }}></i>
          <span className={styles.infoText}>
            Podrá editar o cancelar su reservación en cualquier momento.
          </span>
        </div>
        
        <div className={styles.infoItem}>
          <i className="pi pi-exclamation-circle" style={{ color: 'var(--Main-3, #1BECF5)' }}></i>
          <span className={styles.infoText}>
            Solo podrá solicitar una reservación por usuario registrado
          </span>
        </div>
      </div>
    </div>
  );
};
