"use client";

import React, { useEffect, useMemo } from "react";
import { Dialog } from "primereact/dialog";
import styles from "./LoadingVehiclesDialog.module.scss";

interface LoadingVehiclesDialogProps {
  visible: boolean;
  onHide: () => void;
  onConfirm: () => void;
  loadingVehicles: Array<{ plate: string; department: string }>;
}

/**
 * Dialog que se muestra cuando el usuario intenta pagar mientras hay vehículos cargando deudas
 * 
 * @param visible - Controla la visibilidad del dialog
 * @param onHide - Callback cuando se cancela (cierra el dialog sin hacer nada)
 * @param onConfirm - Callback cuando se confirma (continúa con el pago)
 * @param loadingVehicles - Lista de vehículos que están cargando deudas
 */
const LoadingVehiclesDialog: React.FC<LoadingVehiclesDialogProps> = ({
  visible,
  onHide,
  onConfirm,
  loadingVehicles,
}) => {
  // Aplicar backdrop-filter directamente con JavaScript ya que el CSS compilado no lo incluye
  useEffect(() => {
    if (visible) {
      const applyBlur = () => {
        // Buscar el mask específico de este dialog
        const allMasks = document.querySelectorAll('.p-dialog-mask');
        const maskElement = Array.from(allMasks).find(mask => 
          mask.className.includes('LoadingVehiclesDialog')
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
  }, [visible, styles.mask]);

  // IDs únicos estables para cada vehículo basados en placa y departamento
  const vehicleIds = useMemo(
    () => loadingVehicles.map((vehicle, idx) => 
      `loading-vehicle-${vehicle.plate}-${vehicle.department}-${idx}`
    ),
    [loadingVehicles]
  );

  return (
    <Dialog
      visible={visible}
      onHide={onHide}
      modal={true}
      dismissableMask={false}
      closable={false}
      showHeader={false}
      className={styles.dialog}
      maskClassName={styles.mask}
      baseZIndex={1000000000003}
      appendTo={typeof window !== 'undefined' ? document.body : undefined}
      blockScroll={true}
      draggable={false}
      resizable={false}
    >
      {/* Icono de advertencia */}
      <div className={styles.iconContainer}>
        <i className={`pi pi-exclamation-triangle ${styles.warningIcon}`} aria-hidden="true" />
      </div>

      {/* Título */}
      <h2 className="dialogTitle">Vehículos cargando</h2>

      {/* Subtítulo */}
      <p className="dialogSubtitle">
        Los siguientes vehículos están cargando sus deudas. Si continúas, solo se procesarán los vehículos que ya tienen información disponible.
      </p>

      {/* Lista de vehículos cargando */}
      <div className={styles.vehiclesContainer}>
        {loadingVehicles.map((vehicle, index) => (
          <div key={vehicleIds[index]} className={styles.vehicleItem}>
            <div className={styles.vehicleIconContainer}>
              <i className={`pi pi-spin pi-spinner ${styles.spinnerIcon}`} aria-hidden="true" />
            </div>
            <div className={styles.vehicleInfo}>
              <span className={styles.vehiclePlate}>{vehicle.plate}</span>
              <span className={styles.vehicleDepartment}>{vehicle.department}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Botones */}
      <div className={styles.buttonsContainer}>
        <button
          type="button"
          className="p-button p-button-secondary"
          onClick={onHide}
          aria-label="Cancelar"
        >
          <span>Cancelar</span>
        </button>
        <button
          type="button"
          className="p-button p-button-primary"
          onClick={onConfirm}
          aria-label="Continuar"
        >
          <span>Continuar</span>
        </button>
      </div>
    </Dialog>
  );
};

export default LoadingVehiclesDialog;

