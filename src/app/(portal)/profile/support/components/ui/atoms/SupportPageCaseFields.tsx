import React from "react";
import { PQR } from "@/app/lib/types";
import styles from "../SupportPage.module.scss";

interface SupportPageCaseFieldsProps {
  pqr: PQR;
  className?: string;
}

export const SupportPageCaseFields: React.FC<SupportPageCaseFieldsProps> = ({
  pqr,
  className = "",
}) => {
  return (
    <div className={`${styles.caseFieldsContainer} ${className}`}>
      {/* Campos del caso */}
      <div className={styles.detailRow}>
        <span className={styles.label}>Entidad</span>
        <span className={styles.value}>{pqr.entidad}</span>
      </div>

      <div className={styles.detailRow}>
        <span className={styles.label}>Tipo de Trámite</span>
        <span className={styles.value}>{pqr.tipoTramite}</span>
      </div>

      <div className={styles.detailRow}>
        <span className={styles.label}>Detalles del caso</span>
        <span className={styles.value}>{pqr.detallesCaso}</span>
      </div>
    </div>
  );
};

SupportPageCaseFields.displayName = "SupportPageCaseFields";
