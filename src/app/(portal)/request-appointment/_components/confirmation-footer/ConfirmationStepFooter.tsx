import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ConfirmationDialog } from "../steps/confirmation-dialog";
import styles from "./ConfirmationStepFooter.module.scss";

interface ConfirmationStepFooterProps {
  onEditReservation?: () => void;
  onDeleteReservation?: () => void;
}

export const ConfirmationStepFooter: React.FC<ConfirmationStepFooterProps> = ({ 
  onEditReservation,
  onDeleteReservation 
}) => {
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const router = useRouter();
  // Función para verificar si faltan 30 minutos para la cita
  const canConfirmReservation = () => {
    return true; // Siempre deshabilitado por defecto
  };

  const handleConfirmReservation = () => {
    router.push("/turn-confirmation");
  };

  const handleEditReservation = () => {
    
    onEditReservation?.(); // Navega al paso de selección
  };

  const handleDeleteReservation = () => {
    setShowDeleteDialog(true);
  };

  const handleConfirmDelete = () => {
 
    setShowDeleteDialog(false);
    onDeleteReservation?.(); // Navega al paso 1
  };

  const handleCancelDelete = () => {
    setShowDeleteDialog(false);
  };

  return (
    <div className={styles.footer}>
      {/* Texto informativo */}
      <p className={styles.infoText}>
        La confirmación de reservas se habilitará 30 min antes de la cita, si no confirma su asistencia será liberada automáticamente.
      </p>

      {/* Botón de confirmar reserva */}
      <button 
        className={`${styles.confirmButton} ${!canConfirmReservation() ? styles.disabled : ''}`}
        onClick={handleConfirmReservation}
      >
        <span className={styles.buttonText}>Confirmar reserva</span>
      </button>

      {/* Botones de acción */}
      <div className={styles.buttonContainer}>
        <button 
          className={styles.editButton}
          onClick={handleEditReservation}
        >
          <span className={styles.buttonText}>Editar reserva</span>
        </button>
        <button 
          className={styles.deleteButton}
          onClick={handleDeleteReservation}
        >
          <span className={styles.buttonText}>Eliminar reserva</span>
        </button>
      </div>

      {/* Diálogo de confirmación para eliminar */}
      <ConfirmationDialog
        visible={showDeleteDialog}
        onHide={handleCancelDelete}
        title="Eliminación de reserva"
        subtitle="¿Está seguro que desea eliminar su reserva?"
        acceptButtonText="Eliminar reserva"
        cancelButtonText="Cancelar"
        onAccept={handleConfirmDelete}
        onCancel={handleCancelDelete}
        selectedDay="viernes, 12 de septiembre"
        selectedTime="10:00 AM - 12:00 PM"
        sede="Bucaramanga"
        reserva="123456789"
        motivo="Pago"
        reverseButtons={true}
      />
    </div>
  );
};
