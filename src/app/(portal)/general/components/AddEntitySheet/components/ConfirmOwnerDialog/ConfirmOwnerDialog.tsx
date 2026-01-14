"use client";

import React, { useState, useEffect, useMemo } from "react";
import { Dialog, InputSwitch } from "@/utils/primeReactLazy";
import styles from "./ConfirmOwnerDialog.module.scss";

interface ConfirmOwnerDialogProps {
  visible: boolean;
  onHide: () => void;
  onConfirm: (saveToGarage?: boolean) => void | Promise<void>;
  onCancel: () => void;
  plate: string;
  documentSuffix?: string; // Últimos 3 dígitos del documento (ej: "370")
  origin?: string; // Origen del dialog (ej: "vehicle-payments")
}

/**
 * Dialog de confirmación de propietario
 * 
 * Este componente muestra un dialog para confirmar los últimos 3 dígitos
 * del documento del propietario del vehículo antes de añadirlo.
 * 
 * Al confirmar, ejecuta directamente la acción de guardar el vehículo,
 * sin mostrar el ConfirmEntityDialog adicional.
 * 
 * @param visible - Controla la visibilidad del dialog
 * @param onHide - Callback cuando se cierra el dialog
 * @param onConfirm - Callback asíncrono cuando se confirma (recibe si se debe añadir a "Mis vehículos" y ejecuta el guardado)
 * @param onCancel - Callback cuando se cancela
 * @param plate - Placa del vehículo
 * @param documentSuffix - Últimos 3 dígitos del documento del propietario (opcional, por defecto "***")
 * @param origin - Origen del dialog (opcional, si es "vehicle-payments" muestra el switch para añadir a "Mis vehículos")
 */
const ConfirmOwnerDialog: React.FC<ConfirmOwnerDialogProps> = ({
  visible,
  onHide,
  onConfirm,
  onCancel,
  plate,
  documentSuffix = "***",
  origin,
}) => {
  // Formatear el documento como "******XXX" donde XXX son los últimos 3 dígitos
  // Si documentSuffix es "***" (valor por defecto) o está vacío, mostrar solo asteriscos
  // Si tiene un valor real, mostrar los últimos 3 dígitos
  const formattedDocument = useMemo(() => {
    if (!documentSuffix || documentSuffix === '***' || documentSuffix.trim() === '') {
      return '*********';
    }
    
    // Asegurar que siempre tenga exactamente 3 caracteres
    const suffix = documentSuffix.trim().slice(-3).padStart(3, '0');
    return `******${suffix}`;
  }, [documentSuffix]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [saveToGarage, setSaveToGarage] = useState(false);
  const showSaveToggle = origin === "vehicle-payments";

  const handleConfirm = async () => {
    setIsSubmitting(true);
    try {
      const saveToGarageValue = showSaveToggle ? saveToGarage : undefined;
      await onConfirm(saveToGarageValue);
    } catch (error) {
      throw error;
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = () => {
    setSaveToGarage(false); // Resetear el switch al cancelar
    onCancel();
  };

  // Resetear el switch cuando se cierra el dialog
  useEffect(() => {
    if (!visible) {
      setSaveToGarage(false);
    }
  }, [visible]);

  // Aplicar backdrop-filter directamente con JavaScript ya que el CSS compilado no lo incluye
  useEffect(() => {
    if (visible) {
      const applyBlur = () => {
        // Buscar el mask específico de este dialog
        const allMasks = document.querySelectorAll('.p-dialog-mask');
        const maskElement = Array.from(allMasks).find(mask => 
          mask.className.includes('ConfirmOwnerDialog')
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
      // Clase para el mask de fondo con efecto blur
      maskClassName={styles.mask}
      // Z-index alto para asegurar que esté por encima de otros elementos
      baseZIndex={10001}
      // Montar el Dialog en body para evitar problemas de apilamiento
      appendTo={typeof window !== 'undefined' ? document.body : undefined}
      // Bloquear scroll del fondo cuando el modal está abierto
      blockScroll={true}
      className={styles.dialog}
      contentClassName={styles.dialogContent}
      showHeader={false}
      closable={false}
      draggable={false}
      resizable={false}
      position="center"
    >
      <div className={styles.container}>
        {/* Título */}
        <h2 className="dialogTitle">Confirmación de propietario</h2>
        
        {/* Subtítulo */}
        <p className="dialogSubtitle2">
          Confirme los últimos 3 dígitos del número de documento del propietario
        </p>

        {/* Container de información */}
        <div className={styles.infoContainer}>
          <span className={styles.plateText}>{plate}</span>
          <span className={styles.documentText}>{formattedDocument}</span>
        </div>

        {/* Toggle para añadir a "Mis vehículos" */}
        {showSaveToggle && (
          <div className={styles.saveToggleContainer}>
            <div className={styles.saveToggleContent}>
              <InputSwitch
                checked={saveToGarage}
                onChange={(e) => {
                  const newValue = e.value ?? false;
                  setSaveToGarage(newValue);
                }}
                disabled={isSubmitting}
              />
              <span className={styles.saveToggleText}>Añadir a "Mis vehículos"</span>
            </div>
          </div>
        )}

        {/* Container de botones */}
        <div className={styles.buttonContainer}>
        <button
          type="button"
          className="p-button p-button-primary"
          onClick={handleConfirm}
          disabled={isSubmitting}
            aria-label={isSubmitting ? "Guardando..." : "Confirmar"}
        >
          <span>{isSubmitting ? "Guardando..." : "Confirmar"}</span>   
        </button>

        <button
          type="button"
          className="p-button p-button-secondary"
          onClick={handleCancel}
          disabled={isSubmitting}
            aria-label="Cancelar"
        >
          <span>Cancelar</span>
        </button>
        </div>
      </div>
    </Dialog>
  );
};

export default ConfirmOwnerDialog;

