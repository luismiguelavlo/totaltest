import React, { useCallback, useMemo, useEffect, useState } from "react";
import styles from "./ResetWrapper.module.scss";
import { Steps } from "primereact/steps";
import { Button } from "primereact/button";
import { useValidation } from "../../validation-context/ValidationContext";

// Tipos para mejor type safety
interface ResetWrapperProps {
  children: React.ReactNode;
  activeIndex: number;
  setActiveIndex: (index: number) => void;
  handleButtonClick: () => void;
  isCurrentStepValid: boolean; // Prop para validación del paso actual
}

// Constantes para evitar magic numbers
const STEPS_COUNT = 3;

// Configuración de pasos con etiquetas descriptivas
const STEPS_CONFIG = [
  { id: 0, label: "Confirmación de Email", key: "emailConfirmation" },
  { id: 1, label: "Verificación de Email", key: "emailVerification" },
  { id: 2, label: "Nueva Contraseña", key: "newPassword" }
];

export const ResetWrapper: React.FC<ResetWrapperProps> = ({
  children,
  activeIndex,
  setActiveIndex,
  handleButtonClick,
  isCurrentStepValid,
}) => {
  const { getStepValid, version } = useValidation();
  const [currentValid, setCurrentValid] = useState(isCurrentStepValid);
  const [remaining, setRemaining] = useState<number>(60); // 10 minutos en segundos
  const [canResend, setCanResend] = useState<boolean>(false);

  useEffect(() => {
    const map = ["emailConfirmation", "emailVerification", "newPassword"] as const;
    const key = map[activeIndex];
    setCurrentValid(getStepValid(key));
  }, [activeIndex, getStepValid, version]);

  // Temporizador solo para el paso de verificación de email (índice 1)
  useEffect(() => {
    if (activeIndex !== 1) return;
    if (canResend) return;
    const interval = setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setCanResend(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [activeIndex, canResend]);

  const formatMMSS = (totalSeconds: number) => {
    const mm = Math.floor(totalSeconds / 60).toString().padStart(2, "0");
    const ss = (totalSeconds % 60).toString().padStart(2, "0");
    return `${mm}:${ss}`;
  };

  const handleResend = () => {
    if (activeIndex !== 1 || !canResend) return;
    // Aquí iría la lógica real para reenviar el código (API)
    // Reiniciar cooldown
    setCanResend(false);
    setRemaining(60);
  };
  // ===== FUNCIONES DE NAVEGACIÓN =====
  
  /**
   * Maneja la selección de pasos - DESHABILITADO para Control Centralizado
   */
  const handleStepSelect = useCallback((e: { index: number }) => {
    // ❌ BLOQUEADO: Navegación directa deshabilitada
  }, []);

  // ===== FUNCIONES DE RENDERIZADO =====
  
  /**
   * Renderiza el template personalizado para cada paso
   */
  const renderStepTemplate = useCallback((item: any, index: number) => {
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
          style={{ cursor: 'default' }} // Indicar que no es clickeable
        >
          {isActive ? (
            <svg xmlns="http://www.w3.org/2000/svg" width="15" height="14" viewBox="0 0 15 14" fill="none">
            <path fillRule="evenodd" clipRule="evenodd" d="M2.21967 3.96967C2.51256 3.67678 2.98744 3.67678 3.28033 3.96967L7.75 8.43934L12.2197 3.96967C12.5126 3.67678 12.9874 3.67678 13.2803 3.96967C13.5732 4.26256 13.5732 4.73744 13.2803 5.03033L8.28033 10.0303C7.98744 10.3232 7.51256 10.3232 7.21967 10.0303L2.21967 5.03033C1.92678 4.73744 1.92678 4.26256 2.21967 3.96967Z" fill="#020F1D"/>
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
   * Genera el modelo de pasos para PrimeReact Steps - OPTIMIZADO
   */
  const stepsModel = useMemo(() => {
    return Array.from({ length: STEPS_COUNT }, (_, index) => ({
      label: "",
      className: styles.stepsItem,
      template: () => renderStepTemplate(null, index)
    }));
  }, [renderStepTemplate]);

  // ===== RENDERIZADO CONDICIONAL =====
  
  /**
   * Renderiza el botón continuar para pasos intermedios
   */
  
  const renderContinueButton = () => (
    <div className="buttons">
      <Button
        className={`p-button-primary ${styles.customeButton}`}
        label="Continuar"
        onClick={handleButtonClick}
        disabled={!currentValid}
      />
      {activeIndex === 1 && (
        <Button
          type="button"
          className={`p-button-primary ${styles.customeButton}`}
          label={canResend ? "Reenviar código" : `Reenviar código (${formatMMSS(remaining)})`}
          disabled={!canResend}
          onClick={handleResend}
        />
      )}
    </div>
  );

  /**
   * Renderiza el botón para el paso final (redirigir a /login)
   */
  const renderFinalStepButton = () => (
    <div className="buttons">
      <Button
        className={`p-button-primary ${styles.customeButton}`}
        label="Restablecer"
        onClick={() => window.location.href = '/login'}
        disabled={!isCurrentStepValid}
      />
    </div>
  );

  // ===== RENDERIZADO PRINCIPAL =====
  
  return (
    <div className={styles.container}>
      {/* Contenedor de progreso con pasos personalizados - SOLO LECTURA */}
      <div className={styles.progressContainer}>
        <Steps
          className={styles.steps}
          activeIndex={activeIndex}
          onSelect={handleStepSelect} // ✅ FUNCIÓN BLOQUEADA
          model={stepsModel}
          readOnly={true} // ✅ SOLO LECTURA - No permite selección directa
          style={{ "--progress": `${activeIndex / (STEPS_COUNT - 1)}` } as React.CSSProperties}
        />
      </div>

      {/* Contenido de los pasos */}
      {children}
      
      {/* Renderizado condicional de botones */}
      {activeIndex < STEPS_COUNT - 1 ? renderContinueButton() : renderFinalStepButton()}
    </div>
  );
};
