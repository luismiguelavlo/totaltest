"use client";

import React, { useMemo } from "react";
import { Dialog } from "primereact/dialog";
import styles from "./ConfirmEntityDialog.module.scss";
import { useToast } from "@/contexts/ToastProvider";
import { logger } from "@/utils/logger";

type ConfirmEntityType = "vehicle" | "property";

export interface ConfirmSummary {
  iconSrc: string;
  title: string;
  lines: string[];
}

interface ConfirmEntityDialogProps {
  type: ConfirmEntityType;
  visible: boolean;
  onHide: () => void;
  onAccept: () => void | Promise<void>;
  title?: string;
  subtitle?: string;
  summary: ConfirmSummary;
}

const ConfirmEntityDialog: React.FC<ConfirmEntityDialogProps> = ({
  type,
  visible,
  onHide,
  onAccept,
  title,
  subtitle,
  summary,
}) => {
  const headerTitle = title ?? (type === "vehicle" ? "Verificación de vehículos" : "Verificación de propiedades");
  const headerSubtitle = subtitle ?? "Por favor, verifica los datos ingresados.";

  const { show } = useToast();

  // IDs únicos estables para las líneas del resumen
  const lineIds = useMemo(
    () => summary.lines.map((line, idx) => `summary-line-${idx}-${line.substring(0, 10).replace(/\s+/g, '-')}`),
    [summary.lines]
  );

  const handleAccept = async () => {
    try {
      await onAccept();
      show({
        severity: "success",
        summary: "Cambios guardados correctamente",
        detail: "Tus cambios realizados fueron guardados correctamente.",
        life: 4000,
      });
    } catch (e) {
      // Registrar el error para debugging
      logger.error("Error al aceptar cambios en ConfirmEntityDialog", e, {
        component: "ConfirmEntityDialog",
        action: "handleAccept",
        type,
      });
      
      show({
        severity: "error",
        summary: "Cambios no guardados",
        detail:
          "Lo sentimos, encontramos un error inesperado. Por favor reinicia el aplicativo e intente nuevamente.",
        life: 5000,
      });
    }
  };

  return (
    <Dialog
      visible={visible}
      onHide={onHide}
      modal
      showHeader={false}
      draggable={false}
      resizable={false}
      appendTo={typeof window !== "undefined" ? document.body : undefined}
      baseZIndex={1000000000003}
      className={styles.dialog}
      contentClassName={styles.dialogContent}
    >
      <div className={styles.container}>
        <h3 className="dialogTitle">{headerTitle}</h3>
        <p className="dialogSubtitle">{headerSubtitle}</p>

        <div className={styles.summaryBox}>
          <div className={styles.summaryHeader}>
            <img src={summary.iconSrc} alt="icono" className={styles.summaryIcon} />
            <span className={styles.summaryTitle}>{summary.title}</span>
          </div>
          <div className={styles.summaryLines}>
            {summary.lines.map((line, idx) => (
              <span key={lineIds[idx]} className={styles.summaryLine}>{line}</span>
            ))}
          </div>
        </div>

        <div className={styles.footerButtons}>
          <button type="button" className="p-button p-button-primary" onClick={handleAccept} aria-label="Aceptar">
            <span>Aceptar</span>
          </button>
          <button type="button" className="p-button p-button-secondary" onClick={onHide} aria-label="Cancelar">
            <span>Cancelar</span>
          </button>
        </div>
      </div>
    </Dialog>
  );
};

export default ConfirmEntityDialog;


