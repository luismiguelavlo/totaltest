'use client';

import React, { useCallback, useMemo } from 'react';
import { Steps } from 'primereact/steps';
import styles from './Wrapper.module.scss';
import { STEPS_CONFIG } from './constants';
import type { RegistrationMode } from '@/types/registration.types';

interface RegistrationStepsProps {
  activeIndex: number;
  mode: RegistrationMode;
  totalSteps?: number;
  onStepSelect?: (e: { index: number }) => void;
}

/**
 * Componente para renderizar los pasos del proceso de registro
 *
 * Este componente encapsula la lógica de renderizado de los pasos,
 * incluyendo el template personalizado para cada paso y la generación
 * del modelo para PrimeReact Steps.
 *
 * Características:
 * - Renderiza pasos personalizados con iconos y conectores
 * - Soporta modos 'normal' y 'social' con diferentes números de pasos
 * - Incluye atributos de accesibilidad (aria-label, aria-current)
 * - Solo lectura (readOnly) para evitar navegación directa
 *
 * @param activeIndex - Índice del paso activo
 * @param mode - Modo de registro ('normal' o 'social')
 * @param totalSteps - Número total de pasos (opcional, se calcula según el modo)
 * @param onStepSelect - Callback cuando se selecciona un paso (opcional, bloqueado por defecto)
 */
export const RegistrationSteps: React.FC<RegistrationStepsProps> = ({
  activeIndex,
  mode,
  totalSteps,
  onStepSelect,
}) => {
  const STEPS_COUNT = totalSteps ?? (mode === 'social' ? 2 : 3);
  const currentStepsConfig = STEPS_CONFIG[mode];

  /**
   * Renderiza el template personalizado para cada paso
   *
   * @param item - Item del paso (no usado, pero requerido por PrimeReact)
   * @param index - Índice del paso
   * @returns JSX del template del paso
   */
  const renderStepTemplate = useCallback(
    (item: any, index: number) => {
      const isActive = index === activeIndex;

      return (
        <div className={styles.minimalStepItem}>
          {/* Círculo del paso - SIN NAVEGACIÓN DIRECTA */}
          <div
            className={`${styles.minimalStepCircle} ${isActive ? styles.active : styles.inactive}`}
            aria-label={`Paso ${index + 1}: ${currentStepsConfig[index]?.label}`}
            aria-current={isActive ? 'step' : undefined}
            style={{ cursor: 'default' }} // Indicar que no es clickeable
          >
            {isActive ? (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="15"
                height="14"
                viewBox="0 0 15 14"
                fill="none"
                aria-hidden="true"
              >
                <path
                  fillRule="evenodd"
                  clipRule="evenodd"
                  d="M2.21967 3.96967C2.51256 3.67678 2.98744 3.67678 3.28033 3.96967L7.75 8.43934L12.2197 3.96967C12.5126 3.67678 12.9874 3.67678 13.2803 3.96967C13.5732 4.26256 13.5732 4.73744 13.2803 5.03033L8.28033 10.0303C7.98744 10.3232 7.51256 10.3232 7.21967 10.0303L2.21967 5.03033C1.92678 4.73744 1.92678 4.26256 2.21967 3.96967Z"
                  fill="#020F1D"
                />
              </svg>
            ) : (
              <div className={styles.dot} aria-hidden="true" />
            )}
          </div>

          {/* Línea conectora */}
          {index < STEPS_COUNT - 1 && (
            <div
              className={`${styles.stepConnector} ${
                isActive ? styles.stepConnectorCompleted : styles.stepConnectorInactive
              }`}
              aria-hidden="true"
            />
          )}
        </div>
      );
    },
    [activeIndex, currentStepsConfig, STEPS_COUNT]
  );

  /**
   * Genera el modelo de pasos para PrimeReact Steps
   */
  const stepsModel = useMemo(
    () =>
      Array.from({ length: STEPS_COUNT }, (_, index) => ({
        label: '',
        className: styles.stepsItem,
        template: () => renderStepTemplate(null, index),
      })),
    [STEPS_COUNT, renderStepTemplate]
  );

  /**
   * Maneja la selección de pasos - DESHABILITADO para Control Centralizado
   */
  const handleStepSelect = useCallback(
    (e: { index: number }) => {
      // ❌ BLOQUEADO: Navegación directa deshabilitada
      // Si se proporciona un callback personalizado, llamarlo
      if (onStepSelect) {
        onStepSelect(e);
      }
    },
    [onStepSelect]
  );

  return (
    <nav
      className={`${styles.progressContainer} ${mode === 'social' ? styles.socialProgress : ''}`}
      aria-label="Progreso del registro"
      role="navigation"
    >
      {/* Elemento progress para accesibilidad */}
      <progress
        value={activeIndex + 1}
        max={STEPS_COUNT}
        aria-label={`Progreso: Paso ${activeIndex + 1} de ${STEPS_COUNT}`}
        style={{ position: 'absolute', width: '1px', height: '1px', opacity: 0, pointerEvents: 'none' }}
      />
      <Steps
        className={styles.steps}
        activeIndex={activeIndex}
        onSelect={handleStepSelect}
        model={stepsModel}
        readOnly={true} // ✅ SOLO LECTURA - No permite selección directa
        style={
          {
            '--progress': `${activeIndex / (STEPS_COUNT - 1)}`,
          } as React.CSSProperties
        }
        aria-label={`Proceso de registro - Paso ${activeIndex + 1} de ${STEPS_COUNT}`}
        aria-live="polite"
        aria-atomic="true"
      />
    </nav>
  );
};

