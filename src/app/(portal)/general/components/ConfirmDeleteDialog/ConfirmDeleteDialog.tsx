"use client";

import React, { useEffect } from "react";
import { Dialog } from "primereact/dialog";
import styles from "./ConfirmDeleteDialog.module.scss";

type DeleteKind = "vehicle" | "property";

interface ConfirmDeleteDialogProps {
  kind: DeleteKind;
  visible: boolean;
  onHide: () => void;
  onConfirm: () => void | Promise<void>;
  title?: string;
  subtitle?: string;
  preListText?: string;
  afterListText?: string;
  details?: string[]; // líneas informativas bajo el subtítulo
}

const ConfirmDeleteDialog: React.FC<ConfirmDeleteDialogProps> = ({
  kind,
  visible,
  onHide,
  onConfirm,
  title,
  subtitle,
  preListText,
  afterListText,
  details = [],
}) => {
  const headerTitle = title ?? (kind === "vehicle" ? "Eliminar vehículo" : "Eliminar dirección");
  const headerSubtitle =
    subtitle ??
    (kind === "vehicle"
      ? "Estas seguro de eliminar el vehículo seleccionado:"
      : "Estas seguro de eliminar la dirección seleccionada:");
  const beforeList =
    preListText ??
    (kind === "vehicle"
      ? "Una vez eliminado no encontradas este vehículo de manera preliminar en:"
      : "Una vez eliminado no encontradas esta dirección de manera preliminar en:");
  const afterList =
    afterListText ??
    "Adicionalmente no recibirás alertas de vigencias por vencer.";

  // Aplicar backdrop-filter directamente con JavaScript ya que el CSS compilado no lo incluye
  useEffect(() => {
    if (visible) {
      const applyBlur = () => {
        // Buscar el mask específico de este dialog
        const allMasks = document.querySelectorAll('.p-dialog-mask');
        const maskElement = Array.from(allMasks).find(mask => 
          mask.className.includes('ConfirmDeleteDialog')
        ) as HTMLElement | undefined;
        
        if (maskElement) {
          // Aplicar backdrop-filter directamente con JavaScript
          maskElement.style.setProperty('backdrop-filter', 'blur(10px)', 'important');
          maskElement.style.setProperty('-webkit-backdrop-filter', 'blur(10px)', 'important');
        }
      };
      
      // Aplicar inmediatamente y también después de un pequeño delay para asegurar que PrimeReact haya renderizado
      applyBlur();
      const timeoutId = setTimeout(applyBlur, 100);
      
      return () => {
        clearTimeout(timeoutId);
      };
    }
  }, [visible]);

  return (
    <Dialog
      visible={visible}
      onHide={onHide}
      modal={true}
      dismissableMask={false}
      showHeader={false}
      draggable={false}
      resizable={false}
      appendTo={typeof window !== "undefined" ? document.body : undefined}
      baseZIndex={10001}
      blockScroll={true}
      className={styles.dialog}
      contentClassName={styles.dialogContent}
      maskClassName={styles.mask}
    >
      <div className={styles.container}>
        <h3 className="dialogTitle">{headerTitle}</h3>
        <p className="dialogSubtitle2">{headerSubtitle}</p>
        <p className="dialogSubtitle2">{beforeList}</p>

        {details.length > 0 && (
          <div className={styles.summaryBlock}>
            {details.map((line) => {
              // Usar el contenido del string como key (asumiendo que cada línea es única)
              // Si hay duplicados, combinamos con un hash simple del contenido
              const uniqueKey = `detail-${line}`;
              return (
                <span key={uniqueKey} className={styles.summaryLine}>• {line}</span>
              );
            })}
          </div>
        )}

        <p className="dialogSubtitle2">{afterList}</p>

        <div className={styles.footerButtons}>
          <button type="button" className="p-button p-button-primary" onClick={onConfirm} aria-label={kind === "vehicle" ? "Eliminar vehículo" : "Eliminar dirección"}>
            <span>{kind === "vehicle" ? "Eliminar vehículo" : "Eliminar dirección"}</span>
          </button>
          <button type="button" className="p-button p-button-secondary" onClick={onHide} aria-label="Cancelar">
            <span>Cancelar</span>
          </button>
        </div>
      </div>
    </Dialog>
  );
};

export default ConfirmDeleteDialog;


