'use client';

import { useState, useEffect, useCallback } from 'react';
import { useSelector } from 'react-redux';
import { RootState } from '@/store/store';
import { useToast } from '@/contexts/ToastProvider';
import { useRegisterByEmail, useResendRegisterOtp } from './index';
import { TIME_SECONDS } from '@/app/lib/constants';
import { VERIFICATION_CODE_LENGTH } from '@/app/(auth)/_components/register/registration-wrapper/constants';
import { logger } from '@/utils/logger';
import type { RegistrationMode } from '@/types/registration.types';

/**
 * Hook para manejar la verificación de código de registro
 *
 * Este hook centraliza toda la lógica relacionada con la verificación
 * del código OTP enviado por email, incluyendo el temporizador de cooldown
 * para reenvío y el manejo de errores.
 *
 * Características:
 * - Maneja la verificación del código OTP
 * - Gestiona el temporizador de cooldown para reenvío
 * - Formatea el tiempo restante en formato MM:SS
 * - Extrae y traduce mensajes de error
 * - Valida la longitud del código antes de verificar
 *
 * @param mode - Modo de registro ('normal' o 'social')
 * @param activeIndex - Índice del paso actual
 * @param isCurrentStepValid - Indica si el paso actual es válido
 * @param onVerificationSuccess - Callback cuando la verificación es exitosa
 * @returns Objeto con funciones y estado para verificación de código
 */
export const useCodeVerification = (
  mode: RegistrationMode,
  activeIndex: number,
  isCurrentStepValid: boolean,
  onVerificationSuccess: () => void
) => {
  const reg = useSelector((s: RootState) => s.registration);
  const toast = useToast();
  const { verifyCode } = useRegisterByEmail();
  const { resend: resendRegisterOtp, loading: resendLoading } = useResendRegisterOtp();

  const [remaining, setRemaining] = useState<number>(TIME_SECONDS.RESEND_CODE_COOLDOWN);
  const [canResend, setCanResend] = useState<boolean>(false);

  /**
   * Formatea segundos totales en formato MM:SS
   *
   * @param totalSeconds - Segundos totales a formatear
   * @returns String en formato MM:SS
   */
  const formatMMSS = useCallback((totalSeconds: number): string => {
    const mm = Math.floor(totalSeconds / 60)
      .toString()
      .padStart(2, '0');
    const ss = (totalSeconds % 60).toString().padStart(2, '0');
    return `${mm}:${ss}`;
  }, []);

  /**
   * Traduce mensajes de éxito del API a español
   *
   * @param message - Mensaje del API
   * @returns Mensaje traducido
   */
  const translateResendSuccessMessage = useCallback((message: string): string => {
    if (
      message?.includes('Verification code resent to email successfully') ||
      message?.includes('resent to email successfully')
    ) {
      return 'Código de verificación reenviado al correo electrónico exitosamente.';
    }

    // Si el mensaje ya está en español o no necesita traducción, retornarlo tal cual
    return message ?? 'Código de verificación reenviado exitosamente.';
  }, []);

  /**
   * Traduce mensajes de error OTP a español
   *
   * @param message - Mensaje de error
   * @returns Mensaje traducido
   */
  const translateOTPErrorMessage = useCallback((message: string): string => {
    const defaultMessage =
      'El código ingresado es incorrecto o ha expirado. Por favor, verifica e intenta de nuevo.';

    if (message.includes('Invalid or expired OTP') || message.includes('Invalid or expired')) {
      return defaultMessage;
    }

    return message;
  }, []);

  /**
   * Extrae el mensaje de error del formato del backend con prioridades
   *
   * Prioridades:
   * 1. errors[0] desde responseData (preservado por AuthenticationError)
   * 2. status.message desde responseData
   * 3. message desde responseData
   * 4. errors[0] desde response.data (compatibilidad con estructura original)
   * 5. status.message desde response.data
   * 6. message desde response.data
   * 7. message del error (AuthenticationError, AppError, etc.)
   * 8. Default
   *
   * @param error - Objeto de error
   * @returns Mensaje de error extraído y traducido
   */
  const extractVerificationErrorMessage = useCallback(
    (error: any): string => {
      const defaultMessage =
        'El código ingresado es incorrecto o ha expirado. Por favor, verifica e intenta de nuevo.';

      // Extraer mensaje con prioridad
      const errorMessage =
        (error?.responseData?.errors &&
        Array.isArray(error.responseData.errors) &&
        error.responseData.errors.length > 0
          ? error.responseData.errors[0]
          : null) ??
        error?.responseData?.status?.message ??
        error?.responseData?.message ??
        (error?.response?.data?.errors &&
        Array.isArray(error.response.data.errors) &&
        error.response.data.errors.length > 0
          ? error.response.data.errors[0]
          : null) ??
        error?.response?.data?.status?.message ??
        error?.response?.data?.message ??
        error?.message ??
        defaultMessage;

      return translateOTPErrorMessage(errorMessage);
    },
    [translateOTPErrorMessage]
  );

  /**
   * Maneja la verificación del código de registro
   *
   * Valida que el paso actual sea válido y que el código tenga la longitud correcta
   * antes de intentar verificar. Si la verificación es exitosa, llama al callback
   * onVerificationSuccess.
   */
  const handleCodeVerification = useCallback(async () => {
    if (!isCurrentStepValid) return;
    if (!reg.code || reg.code.length !== VERIFICATION_CODE_LENGTH) return;

    try {
      await verifyCode(reg.code);
      logger.info('Code verification successful', {
        component: 'useCodeVerification',
        action: 'handleCodeVerification',
      });
      onVerificationSuccess();
    } catch (error: any) {
      const errorMessage = extractVerificationErrorMessage(error);
      logger.error('Code verification failed', {
        component: 'useCodeVerification',
        action: 'handleCodeVerification',
        error: errorMessage,
        originalError: error?.message ?? error,
      });
      toast.show({
        severity: 'error',
        summary: 'Error de verificación',
        detail: errorMessage,
      });
    }
  }, [isCurrentStepValid, reg.code, verifyCode, toast, onVerificationSuccess, extractVerificationErrorMessage]);

  /**
   * Maneja el reenvío del código de verificación
   *
   * Valida que el cooldown haya terminado y que haya un email disponible
   * antes de intentar reenviar. Reinicia el temporizador después de un
   * reenvío exitoso.
   */
  const handleResend = useCallback(async () => {
    if (!canResend || !reg.email) {
      logger.warn('Resend code called but conditions not met', {
        component: 'useCodeVerification',
        action: 'handleResend',
        canResend,
        hasEmail: !!reg.email,
      });
      return;
    }

    try {
      const result = await resendRegisterOtp(reg.email);
      setCanResend(false);
      setRemaining(TIME_SECONDS.RESEND_CODE_COOLDOWN);

      logger.info('Code resent successfully', {
        component: 'useCodeVerification',
        action: 'handleResend',
        email: reg.email,
      });

      // Mostrar toast de éxito con el mensaje del API traducido
      const successMessage = translateResendSuccessMessage(result.message ?? '');
      toast.show({
        severity: 'success',
        summary: 'Código reenviado',
        detail: successMessage,
      });
    } catch (error: any) {
      // Mostrar error si falla el reenvío
      const errorMessage =
        error?.response?.data?.errors?.[0] ??
        error?.response?.data?.status?.message ??
        error?.response?.data?.message ??
        error?.message ??
        'No se pudo reenviar el código. Por favor, intenta de nuevo.';

      logger.error('Failed to resend code', {
        component: 'useCodeVerification',
        action: 'handleResend',
        error: errorMessage,
        originalError: error?.message ?? error,
        email: reg.email,
      });

      toast.show({
        severity: 'error',
        summary: 'Error',
        detail: errorMessage,
      });
    }
  }, [canResend, reg.email, resendRegisterOtp, toast, translateResendSuccessMessage]);

  // Efecto del temporizador para "Reenviar código" solo en el paso de Verificación (índice 2) y modo normal
  useEffect(() => {
    if (mode !== 'normal' || activeIndex !== 2) return; // Solo correr en modo normal y paso de Verificación
    if (canResend) return; // Ya habilitado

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
  }, [activeIndex, canResend, mode]);

  return {
    handleCodeVerification,
    handleResend,
    formatMMSS,
    remaining,
    canResend,
    resendLoading,
  };
};

