import React from "react";
import { PQR } from "@/app/lib/types";
import styles from "../SupportPage.module.scss";

interface SupportPageUserFieldsProps {
  pqr: PQR;
  className?: string;
}

export const SupportPageUserFields: React.FC<SupportPageUserFieldsProps> = ({
  pqr,
  className = "",
}) => {
  return (
    <div className={`${styles.userFieldsContainer} ${className}`}>
      {/* Fecha de solicitud */}
      <div className={styles.detailRow}>
        <span className={styles.label}>Fecha de solicitud</span>
        <span className={styles.value}>{pqr.fechaSolicitud}</span>
      </div>

      {/* Campos de usuario */}
      <div className={styles.detailRow}>
        <span className={styles.label}>Nombres</span>
        <span className={styles.value}>{pqr.nombres}</span>
      </div>

      <div className={styles.detailRow}>
        <span className={styles.label}>Apellidos</span>
        <span className={styles.value}>{pqr.apellidos}</span>
      </div>

      <div className={styles.detailRow}>
        <span className={styles.label}>Núm. de documento</span>
        <span className={styles.value}>{pqr.numeroDocumento}</span>
      </div>

      <div className={styles.detailRow}>
        <span className={styles.label}>Correo Electrónico</span>
        <span className={styles.value}>{pqr.email}</span>
      </div>

      <div className={styles.detailRow}>
        <span className={styles.label}>Núm. de celular</span>
        <span className={styles.value}>{pqr.telefono}</span>
      </div>
    </div>
  );
};

SupportPageUserFields.displayName = "SupportPageUserFields";
