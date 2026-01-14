import React from "react";
import { ReservationCard } from "../reservation-card";
import styles from "./ConfirmationStep.module.scss";

export const ConfirmationStep: React.FC = () => {
  return (
    <div className={styles.stepContent}>
      <h2 className={styles.stepTitle}>Reservación a la espera de confirmación</h2>
      
      <ReservationCard
        selectedDay="viernes, 12 de septiembre"
        selectedTime="10:00 AM - 12:00 PM"
        sede="Bucaramanga"
        reserva="123456789"
        motivo="Pago"
        showHeader={true}
      />
    </div>
  );
};
