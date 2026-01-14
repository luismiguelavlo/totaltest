import React from "react";
import styles from "./ConfirmDialog.module.scss";
import Image from "next/image";

interface ConfirmDialogProps {
  visible: boolean;
  onAccept: () => void;
  onReject: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  visible,
  onAccept,
  onReject,
}) => {
  if (!visible) return null;

  return (
    <div className={styles.overlay}>
      <div className={styles.dialogContainer}>
        {/* Icono de exclamación */}
        <div className={styles.iconContainer}>
          <Image
            src="/imgs/exclemation-circle.svg"
            alt="Advertencia"
            width={64}
            height={64}
            priority
          />
        </div>

        {/* Título */}
        <h3 className={styles.title}>
          Cancelar Proceso de Restablecimiento
        </h3>

        {/* Mensaje */}
        <p className={styles.message}>
          ¿Está usted seguro que desea cancelar el proceso de restablecimiento de contraseña?
        </p>

        {/* Botones */}
        <div className={styles.buttonContainer}>
          {/* Botón Volver */}
          <button className={styles.volverButton} onClick={onReject}>
            Volver
          </button>

          {/* Botón Cancelar Restablecimiento */}
          <button className={styles.cancelarButton} onClick={onAccept}>
            Cancelar Restablecimiento
          </button>
        </div>
      </div>
    </div>
  );
};
