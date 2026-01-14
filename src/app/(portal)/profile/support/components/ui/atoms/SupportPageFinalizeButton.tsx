import React, { useState } from "react";
import { ConfirmationModal } from "./ConfirmationModal";
import { logger } from "@/utils/logger";

interface SupportPageFinalizeButtonProps {
  pqrId: string;
  onFinalize: (pqrId: string) => void;
  className?: string;
}

export const SupportPageFinalizeButton: React.FC<SupportPageFinalizeButtonProps> = ({
  pqrId,
  onFinalize,
  className = "",
}) => {
  const [showModal, setShowModal] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleFinalizeClick = (): void => {
    setShowModal(true);
  };

  const handleConfirmFinalize = async (): Promise<void> => {
    setIsLoading(true);
    try {
      await onFinalize(pqrId);
      setShowModal(false);
    } catch (error) {
      logger.error("Error al finalizar PQR", error, {
        component: "SupportPageFinalizeButton",
        action: "handleConfirmFinalize",
        pqrId,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancelFinalize = (): void => {
    setShowModal(false);
  };

  const handleHideModal = (): void => {
    if (!isLoading) {
      setShowModal(false);
    }
  };

  return (
    <>
      <div className={`buttons ${className}`}>
        <button
          className={`p-button p-button-secondary`}
          onClick={handleFinalizeClick}
          tabIndex={0}
          aria-label="Finalizar PQR como Resuelta"
        >
          <span>Finalizar P.Q.R.S. como Resuelta</span>
        </button>
      </div>

      <ConfirmationModal
        visible={showModal}
        onHide={handleHideModal}
        onConfirm={handleConfirmFinalize}
        onCancel={handleCancelFinalize}
        title="Finalizar ticket"
        message="¿Estas seguro de marcar el ticket como solucionado?"
        confirmLabel="Finalizar ticket"
        cancelLabel="Cancelar"
        loading={isLoading}
      />
    </>
  );
};

SupportPageFinalizeButton.displayName = "SupportPageFinalizeButton";
