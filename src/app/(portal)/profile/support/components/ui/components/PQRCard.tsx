import React from "react";
import { Card } from "primereact/card";
import { PQR } from "@/app/lib/types";
import styles from "../SupportPage.module.scss";

// ===== PROPS =====
interface PQRCardProps {
  pqr: PQR;
  onPQRClick: (pqrId: string) => void;
  onKeyDown: (event: React.KeyboardEvent<HTMLElement>, pqrId: string) => void;
  iconComponent?: React.ReactNode;
}

// ===== COMPONENT =====
export const PQRCard: React.FC<PQRCardProps> = React.memo(({
  pqr,
  onPQRClick,
  onKeyDown,
  iconComponent,
}) => {
  const handleClick = (): void => {
    onPQRClick(pqr.id);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLElement>): void => {
    onKeyDown(event, pqr.id);
  };

  return (
    <button
      type="button"
      className={styles.pqrCardButton}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      aria-label={`PQR ${pqr.id}`}
      style={{ display: 'contents' }}
    >
      <Card className={styles.pqrCard}>
        <div className={styles.cardHeader}>
          <div className={styles.leftSection}>
            {iconComponent}
            <div className={styles.ticketNumber}>{pqr.id}</div>
          </div>
          <div className={styles.rightSection}>
            <div className={styles.chevronContainer}>
              <i className="pi pi-chevron-right" />
            </div>
          </div>
        </div>

        <div className={styles.cardContent}>
          <div className={styles.detailRow}>
            <span className={styles.label}>Fecha de solicitud</span>
            <span className={styles.value}>{pqr.fechaSolicitud}</span>
          </div>
          <div className={styles.detailRow}>
            <span className={styles.label}>Entidad</span>
            <span className={styles.value}>{pqr.entidad}</span>
          </div>
          <div className={styles.detailRow}>
            <span className={styles.label}>Tipo de tramite</span>
            <span className={styles.value}>{pqr.tipoTramite}</span>
          </div>
          <div className={styles.detailRow}>
            <span className={styles.label}>Detalles del caso</span>
            <span className={styles.value}>{pqr.detallesCaso}</span>
          </div>
          {pqr.fechaSolucion && (
            <div className={styles.detailRow}>
              <span className={styles.label}>Fecha de solución</span>
              <span className={styles.value}>{pqr.fechaSolucion}</span>
            </div>
          )}
        </div>
      </Card>
    </button>
  );
});

PQRCard.displayName = "PQRCard";
