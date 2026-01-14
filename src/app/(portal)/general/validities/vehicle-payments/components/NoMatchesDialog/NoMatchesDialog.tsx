"use client";

import React, { useEffect } from "react";
import { Dialog } from "primereact/dialog";
import styles from "./NoMatchesDialog.module.scss";

interface NoMatchesDialogProps {
  visible: boolean;
  onHide: () => void;
}

/**
 * Dialog que se muestra cuando no se encuentran coincidencias para una placa ingresada
 * 
 * @param visible - Controla la visibilidad del dialog
 * @param onHide - Callback cuando se cierra el dialog
 */
const NoMatchesDialog: React.FC<NoMatchesDialogProps> = ({
  visible,
  onHide,
}) => {
  // Aplicar backdrop-filter directamente con JavaScript ya que el CSS compilado no lo incluye
  useEffect(() => {
    if (visible) {
      const applyBlur = () => {
        // Buscar el mask específico de este dialog
        const allMasks = document.querySelectorAll('.p-dialog-mask');
        const maskElement = Array.from(allMasks).find(mask => 
          mask.className.includes('NoMatchesDialog')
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
      closable={false}
      showHeader={false}
      className={styles.dialog}
     // Clase para el mask de fondo con efecto blur
     maskClassName={styles.mask}
     // Z-index mayor que AddEntitySheet (1000000000002) para superponerlo
     baseZIndex={1000000000003}
     // Montar el Dialog en body para que esté fuera del Dialog padre
     appendTo={typeof window !== 'undefined' ? document.body : undefined}
     // Bloquear scroll del fondo cuando el modal está abierto
     blockScroll={true}
     draggable={false}
     resizable={false}
    >
        
      {/* Título */}
      <h2 className="dialogTitle">Sin coincidencias</h2>

      {/* Subtítulo */}
      <p className="title">
        No encontramos coincidencias para tu placa ingresada. Verifica que tu vehículo este registrado para una de estas entidades:
      </p>

      {/* Lista de entidades */}
      <div className={styles.entitiesContainer}>
        <div className={styles.leftColumn}>
          <span className={styles.listItem}>Santander</span>
        </div>
        <div className={styles.rightColumn}>
          <span className={styles.listItem}>Tránsito de Barrancabermeja</span>
          <span className={styles.listItem}>Tránsito de Bucaramanga</span>
          <span className={styles.listItem}>Tránsito de Floridablanca</span>
          <span className={styles.listItem}>Tránsito de Girón</span>
        </div>
      </div>

      {/* Botón Salir */}
      <button
        type="button"
        className="p-button p-button-primary"
        onClick={onHide}
        aria-label="Salir"
      >
        <span>Salir</span>
      </button>
    </Dialog>
  );
};

export default NoMatchesDialog;

