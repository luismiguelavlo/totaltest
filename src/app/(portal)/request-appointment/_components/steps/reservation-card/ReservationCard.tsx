import React from "react";
import Image from "next/image";
import styles from "./ReservationCard.module.scss";

interface ReservationCardProps {
  selectedDay?: string;
  selectedTime?: string;
  sede?: string;
  reserva?: string;
  motivo?: string;
  showHeader?: boolean;
}

export const ReservationCard: React.FC<ReservationCardProps> = ({
  selectedDay = "viernes, 12 de septiembre",
  selectedTime = "10:00 AM - 12:00 PM",
  sede = "Bucaramanga",
  reserva = "123456789",
  motivo = "Pago",
  showHeader = true,
}) => {
  return (
    <div className={styles.contentCard}>
      {/* Header del contentCard */}
      {showHeader && (
        <div className={styles.contentCardHeader}>
          <Image
            src="/imgs/Frame 26087763.png"
            alt="Logo"
            width={24}
            height={24}
            className={styles.logo}
          />
          <div className={styles.headerText}>
            <span className={styles.dayText}>{selectedDay}</span>
            <span className={styles.comma}>,</span>
            <span className={styles.timeText}>{selectedTime}</span>
          </div>
        </div>
      )}
      
      {/* Información de la reserva */}
      <div className={styles.reservationInfo}>
        <div className={styles.infoItem}>
          <span className={styles.infoLabel}>Reserva:</span>
          <span className={styles.infoValue}>{reserva}</span>
        </div>
        <div className={styles.infoItem}>
          <span className={styles.infoLabel}>Motivo:</span>
          <span className={styles.infoValue}>{motivo}</span>
        </div>
        <div className={styles.infoItem}>
          <span className={styles.infoLabel}>Sede:</span>
          <span className={styles.infoValue}>{sede}</span>
        </div>
        <div className={styles.infoItem}>
          <span className={styles.infoLabel}>Día:</span>
          <span className={styles.infoValue}>{selectedDay}</span>
        </div>
        <div className={styles.infoItem}>
          <span className={styles.infoLabel}>Horario:</span>
          <span className={styles.infoValue}>{selectedTime}</span>
        </div>
      </div>
    </div>
  );
};
