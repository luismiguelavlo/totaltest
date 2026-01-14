"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/commons/navbar/Navbar";
import ErrorBoundary from "@/components/commons/Boundary/ErrorBoundary";
import styles from "./page.module.scss";
import { RadioButton } from "primereact/radiobutton";
import { useDeletionReasons } from "@/hooks";

const DeleteReasonsPage = () => {
  const router = useRouter();
  const { reasons, loading, error } = useDeletionReasons();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const isSelected = (id: string) => selectedId === id;

  const handleSelect = (id: string) => {
    setSelectedId(id);
  };

  const canContinue = useMemo(() => selectedId !== null, [selectedId]);

  const handleContinue = () => {
    // Obtener el reasonId seleccionado (solo se permite uno según Figma)
    const selectedReasonId = selectedId;
    if (selectedReasonId) {
      // Pasar el reasonId como query param a la siguiente página
      router.push(`/profile/delete/form?reasonId=${encodeURIComponent(selectedReasonId)}`);
    }
  };

  // Helper: Renderizar contenido de razones
  const renderReasonsContent = () => {
    if (loading) {
      return (
        <div className={styles.loadingState}>
          <span>Cargando razones...</span>
        </div>
      );
    }

    if (error) {
      return (
        <div className={styles.errorState}>
          <span>{error}</span>
        </div>
      );
    }

    return (
      <>
        {reasons.map((reason) => (
          <div key={reason.id} className={styles.row}>
            <div className={styles.rowInner}>
              <span className={styles.reasonText}>{reason.reason}</span>
              <RadioButton
                inputId={`reason-${reason.id}`}
                name="deletionReason"
                value={reason.id}
                checked={isSelected(reason.id)}
                onChange={() => handleSelect(reason.id)}
                aria-label={reason.reason}
              />
            </div>
          </div>
        ))}
      </>
    );
  };

  return (
    <ErrorBoundary>
     
        <Navbar
          showTitle={true}
          showButtonBack={true}
          showButtonRight={false}
          showMenu={false}
          showCalendar={false}
          showShoppingCart={false}
          showInfo={false}
          showRefresh={false}
          title="Motivos de retiro"
          onBack={() => router.back()}
        />
 <div className="main-container">
       
            <p className="subtitle2">
              Nos gustaría saber cómo podemos ser mejor para la próxima ocasión que quieras volver, ¿algún motivo del por qué te vas?
            </p>
        
          {renderReasonsContent()}

          <div className="buttons">
            <button
              type="button"
              className="p-button p-button-primary"
              aria-label="Continuar"
              disabled={!canContinue}
              onClick={handleContinue}
            >
              <span>Continuar</span>
            </button>
          </div>
        </div>
    </ErrorBoundary>
  );
};

export default DeleteReasonsPage;


