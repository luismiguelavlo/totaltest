import React from "react";
import { Card } from "primereact/card";
import { PQR } from "@/app/lib/types";
import styles from "../SupportPage.module.scss";

interface PQRDetailProps {
  pqr: PQR;
  onFinalizePQR?: (pqrId: string) => void;
  onKeyDown: (event: React.KeyboardEvent<HTMLElement>, pqrId: string) => void;
  isReadOnly?: boolean;
  children?: React.ReactNode;
}

export const PQRDetail: React.FC<PQRDetailProps> = ({
  pqr,
  onFinalizePQR,
  onKeyDown,
  isReadOnly = false,
  children,
}) => {
  const handleClick = (): void => {
    // No hacer nada en el detalle, ya estamos viendo la PQR
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLElement>): void => {
    onKeyDown(event, pqr.id);
  };

  return (
    <div className={styles.pqrDetailContainer}>
      {/* Card con información */}
      <button
        type="button"
        onClick={handleClick}
        onKeyDown={handleKeyDown}
        aria-label={`PQR ${pqr.id}`}
        style={{
          background: "none",
          border: "none",
          padding: 0,
          cursor: "pointer",
          width: "100%",
          textAlign: "left",
          display: "block",
        }}
      >
        <Card className={styles.pqrDetailCard}>
        {/* Header con ID */}
        <div className={styles.cardHeader}>
          <div className={styles.iconContainer}>
            {React.Children.toArray(children)[0]}
          </div>
          <span className={styles.ticketNumber}>{pqr.id}</span>
        </div>

        {/* Contenido con nuevos campos */}
        <div className={styles.cardContent}>
          {/* Campos de usuario - Componentizados */}
          {React.Children.toArray(children)[1]}

          {/* Divider - Componentizado */}
          {React.Children.toArray(children)[2]}

          {/* Campos del caso - Componentizados */}
          {React.Children.toArray(children)[3]}
        </div>
        </Card>
      </button>

      {/* Botón de finalizar o Card de respuesta - Componentizados */}
      {React.Children.toArray(children)[4]}  {/* SupportPage.FinalizeButton */}
      {React.Children.toArray(children)[5]}  {/* SupportPage.ResponseCard */}
    </div>
  );
};

PQRDetail.displayName = "PQRDetail";
