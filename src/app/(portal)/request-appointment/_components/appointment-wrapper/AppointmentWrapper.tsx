import React, { useCallback } from "react";
import { Steps } from "primereact/steps";
import { Button } from "primereact/button";
import { ConfirmationStepFooter } from "../confirmation-footer";
import styles from "./AppointmentWrapper.module.scss";

// Constantes para evitar magic numbers
const STEPS_COUNT = 3;

// Configuración de pasos con etiquetas descriptivas
const STEPS_CONFIG = [
  { id: 0, label: "Información", key: "information" },
  { id: 1, label: "Selección", key: "selection" },
  { id: 2, label: "Confirmación", key: "confirmation" }
];

interface AppointmentWrapperProps {
  children: React.ReactNode;
  activeIndex: number;
  setActiveIndex: (index: number) => void;
  handleButtonClick: () => void;
  onBack: () => void;
  isValid?: boolean;
}

export const AppointmentWrapper: React.FC<AppointmentWrapperProps> = ({
  children,
  activeIndex,
  setActiveIndex,
  handleButtonClick,
  onBack,
  isValid = true,
}) => {
  // ===== FUNCIONES DE RENDERIZADO =====
  
  /**
   * Renderiza el template personalizado para cada paso
   */
  const renderStepTemplate = useCallback((item: { label: string } | null, index: number) => {
    const isActive = index === activeIndex;
    
    return (
      <div className={styles.minimalStepItem}>
        {/* Círculo del paso - SIN NAVEGACIÓN DIRECTA */}
        <div 
          className={`${styles.minimalStepCircle} ${
            isActive ? styles.active : styles.inactive
          }`}
          aria-label={`Paso ${index + 1}: ${STEPS_CONFIG[index]?.label}`}
          aria-current={isActive ? 'step' : undefined}
          style={{ cursor: 'default' }}
        >
          {isActive ? (
            <svg viewBox="0 0 24 24" fill="none">
              <polyline points="20,6 9,17 4,12"></polyline>
            </svg>
          ) : (
            <div className={styles.dot} />
          )}
        </div>
        
        {/* Línea conectora */}
        {index < STEPS_COUNT - 1 && (
          <div
            className={`${styles.stepConnector} ${
              isActive ? styles.stepConnectorCompleted : styles.stepConnectorInactive
            }`}
          />
        )}
      </div>
    );
  }, [activeIndex]);

  /**
   * Genera el modelo de pasos para PrimeReact Steps
   */
  const generateStepsModel = useCallback(() => {
    return Array.from({ length: STEPS_COUNT }, (_, index) => ({
      label: "",
      className: styles.stepsItem,
      template: () => renderStepTemplate(null, index)
    }));
  }, [renderStepTemplate]);

  return (
    <div className={styles.appointmentWrapper}>
      {/* Contenedor de progreso con pasos personalizados - SOLO LECTURA */}
      <div className={styles.progressContainer}>
        <Steps
          className={styles.steps}
          activeIndex={activeIndex}
          onSelect={() => {}} // ✅ FUNCIÓN BLOQUEADA
          model={generateStepsModel()}
          readOnly={true} // ✅ SOLO LECTURA - No permite selección directa
          style={{ "--progress": `${activeIndex / (STEPS_COUNT - 1)}` } as React.CSSProperties}
        />
      </div>

      {/* Contenido de los pasos */}
      <div className={styles.stepContent}>
        {children}
      </div>

      {/* Footer condicional - Solo para el último paso */}
      {activeIndex === STEPS_COUNT - 1 ? (
        <ConfirmationStepFooter 
          onEditReservation={() => setActiveIndex(1)}
          onDeleteReservation={() => setActiveIndex(0)}
        />
      ) : (
        <div className={styles.footer}>
          <Button
            className={styles.continueButton}
            label={activeIndex === 0 ? "Reservar turno" : "Reservar"}
            onClick={handleButtonClick}
            disabled={!isValid}
          />
        </div>
      )}
    </div>
  );
};
