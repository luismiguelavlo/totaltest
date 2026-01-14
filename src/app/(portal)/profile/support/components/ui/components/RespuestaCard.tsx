import React from "react";
import { Card } from "primereact/card";
import styles from "../SupportPage.module.scss";

interface RespuestaCardProps {
  respuesta: string;
  className?: string;
}

export const RespuestaCard: React.FC<RespuestaCardProps> = ({
  respuesta,
  className = "",
}) => {
  return (
    <Card className={`${styles.respuestaCard} ${className}`}>
      <div className={styles.cardHeader}>
        <h3 className={styles.respuestaTitle}>Respuesta</h3>
      </div>
      <div className={styles.cardContent}>
        <div className={styles.detailRow}>
          <span className={styles.label}>Detalles del caso</span>
          <span className={styles.value}>{respuesta}</span>
        </div>
      </div>
    </Card>
  );
};

RespuestaCard.displayName = "RespuestaCard";
