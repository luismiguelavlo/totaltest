'use client';

import React from 'react';
import { Button } from 'primereact/button';
import styles from './Wrapper.module.scss';
import type { RegistrationMode } from '@/types/registration.types';

interface RegistrationButtonsProps {
  mode: RegistrationMode;
  activeIndex: number;
  isCurrentStepValid: boolean;
  // Props para botón de registro OAuth
  onOAuthRegistration?: () => void;
  oauthLoading?: boolean;
  // Props para botón de verificación de código
  onCodeVerification?: () => void;
  finalActionLoading?: boolean;
  // Props para botón de reenvío
  onResend?: () => void;
  canResend?: boolean;
  resendLoading?: boolean;
  resendLabel?: string;
  // Props para botón continuar
  onContinue?: () => void;
}

/**
 * Componente para renderizar los botones del proceso de registro
 *
 * Este componente encapsula la lógica de renderizado de los botones,
 * incluyendo botones de continuar, registro OAuth, verificación de código
 * y reenvío de código.
 *
 * Características:
 * - Renderiza botones según el modo y paso actual
 * - Incluye atributos de accesibilidad (aria-label, aria-disabled)
 * - Maneja estados de carga y deshabilitado
 * - Soporta modos 'normal' y 'social'
 *
 * @param mode - Modo de registro ('normal' o 'social')
 * @param activeIndex - Índice del paso actual
 * @param isCurrentStepValid - Indica si el paso actual es válido
 * @param onOAuthRegistration - Callback para registro OAuth
 * @param oauthLoading - Indica si el registro OAuth está en progreso
 * @param onCodeVerification - Callback para verificación de código
 * @param onResend - Callback para reenvío de código
 * @param canResend - Indica si se puede reenviar el código
 * @param resendLoading - Indica si el reenvío está en progreso
 * @param resendLabel - Etiqueta del botón de reenvío (con temporizador)
 * @param onContinue - Callback para continuar al siguiente paso
 */
export const RegistrationButtons: React.FC<RegistrationButtonsProps> = ({
  mode,
  activeIndex,
  isCurrentStepValid,
  onOAuthRegistration,
  oauthLoading = false,
  onCodeVerification,
  finalActionLoading = false,
  onResend,
  canResend = false,
  resendLoading = false,
  resendLabel,
  onContinue,
}) => {
  // Determinar si estamos en el paso final
  const isFinalStep = mode === 'social' ? activeIndex === 1 : activeIndex === 2;

  // Renderizar botones del paso final
  if (isFinalStep) {
    // Modo social: botón de registro OAuth
    if (mode === 'social') {
      return (
        <div className={styles.buttons} role="group" aria-label="Botones de registro">
          <Button
            className={`p-button-primary ${styles.customeButton}`}
            label={oauthLoading ? 'Registrando...' : 'Registrarme'}
            onClick={onOAuthRegistration}
            disabled={!isCurrentStepValid || oauthLoading}
            aria-label={oauthLoading ? 'Registrando usuario...' : 'Completar registro'}
            aria-disabled={!isCurrentStepValid || oauthLoading}
            loading={oauthLoading}
          />
        </div>
      );
    }

    // Modo normal: botón de verificación de código + reenvío
    return (
      <div className={styles.buttons} role="group" aria-label="Botones de verificación">
        <Button
          className={`p-button-primary ${styles.customeButton}`}
          label={finalActionLoading ? 'Registrando...' : 'Registrarme'}
          onClick={onCodeVerification}
          disabled={!isCurrentStepValid || finalActionLoading}
          aria-label="Verificar código y completar registro"
          aria-disabled={!isCurrentStepValid || finalActionLoading}
          loading={finalActionLoading}
        />
        {onResend && (
          <Button
            className={`p-button-secondary ${styles.customeButton}`}
            type="button"
            label={resendLabel ?? 'Reenviar código'}
            disabled={!canResend || resendLoading}
            onClick={onResend}
            aria-label={canResend ? 'Reenviar código de verificación' : 'Reenviar código (cooldown activo)'}
            aria-disabled={!canResend || resendLoading}
            loading={resendLoading}
          />
        )}
      </div>
    );
  }

  // Renderizar botón continuar para pasos intermedios
  return (
    <div className={styles.buttons} role="group" aria-label="Botones de navegación">
      <Button
        className={`p-button-primary ${styles.customeButton}`}
        label="Continuar"
        onClick={onContinue}
        disabled={!isCurrentStepValid}
        aria-label="Continuar al siguiente paso"
        aria-disabled={!isCurrentStepValid}
      />
      {/* Botón de reenvío solo en paso de verificación (modo normal) */}
      {mode === 'normal' && activeIndex === 2 && onResend && (
        <Button
          className={`p-button-secondary ${styles.customeButton}`}
          type="button"
          label={resendLabel ?? 'Reenviar código'}
          disabled={!canResend || resendLoading}
          onClick={onResend}
          aria-label={canResend ? 'Reenviar código de verificación' : 'Reenviar código (cooldown activo)'}
          aria-disabled={!canResend || resendLoading}
          loading={resendLoading}
        />
      )}
    </div>
  );
};

