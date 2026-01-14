import React from "react";
import styles from "./DeleteCardDialog.module.scss";
import Image from "next/image";

interface DeleteCardDialogProps {
  visible: boolean;
  onAccept: () => void;
  onReject: () => void;
  cardBrand?: string;
  lastFourDigits?: string;
}

export const DeleteCardDialog: React.FC<DeleteCardDialogProps> = ({
  visible,
  onAccept,
  onReject,
  cardBrand = "tarjeta",
  lastFourDigits = "****",
}) => {
  if (!visible) return null;

  return (
    <div className={styles.overlay}>
      <div className={styles.dialogContainer}>
        {/* Icono de advertencia */}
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
          Eliminar Tarjeta
        </h3>

        {/* Mensaje */}
        <p className={styles.message}>
          ¿Está seguro que desea eliminar su {cardBrand} terminada en {lastFourDigits}? Esta acción no se puede deshacer.
        </p>

        {/* Botones */}
        <div className={styles.buttonContainer}>
          {/* Botón Cancelar */}
          <button className={styles.cancelButton} onClick={onReject}>
            Cancelar
          </button>

          {/* Botón Eliminar */}
          <button className={styles.deleteButton} onClick={onAccept}>
            Eliminar Tarjeta
          </button>
        </div>
      </div>
    </div>
  );
};
