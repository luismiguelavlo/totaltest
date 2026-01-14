import React, { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import styles from "./Wrapper.module.scss";
import { RegistrationSteps } from "./RegistrationSteps";
import { RegistrationButtons } from "./RegistrationButtons";
import { useValidation } from "../../validation-context/ValidationContext";
import { SuccessDialog } from "../../shared/success-dialog/SuccessDialog";
import { EmailModal } from "../../shared/email-modal";
import { useRegisterByEmail, useRegisterOAuth, useRegistrationValidation, useOAuthRegistration, useCodeVerification, useRegistrationErrorHandler, useRegistrationNavigation } from "@/hooks";
import { useSelector } from "react-redux";
import { RootState } from "@/store/store";
import { useToast } from "@/contexts/ToastProvider";
import { logger } from "@/utils/logger";
import type { 
  RegistrationWrapperProps, 
  PendingOAuthRegistration
} from "@/types/registration.types";

export const RegistrationWrapper: React.FC<RegistrationWrapperProps> = ({
  children,
  activeIndex,
  setActiveIndex,
  handleButtonClick,
  mode = 'normal',
  provider = 'red social',
  totalSteps,
}) => {
  // Configuración dinámica según el modo
  const STEPS_COUNT = totalSteps ?? (mode === 'social' ? 2 : 3);
  const [isCurrentStepValid, setIsCurrentStepValid] = useState(false);
  const [showSuccessDialog, setShowSuccessDialog] = useState(false);
  const { version } = useValidation();
  const { getCurrentStepValidation: getCurrentStepValidationFromHook } = useRegistrationValidation(mode);
  
  // Hook para manejo de errores del servidor
  const { serverError, setServerError, handleServerError, clearServerError } = useRegistrationErrorHandler();
  
  const { sendCode } = useRegisterByEmail();
  const { register: registerOAuth, loading: oauthLoading } = useRegisterOAuth();
  const reg = useSelector((s: RootState) => s.registration);
  const toast = useToast();
  const router = useRouter();
  
  // Hook para lógica OAuth
  const {
    getSupabaseUser,
    normalizeOAuthProvider,
    buildFullName,
    validateFullName,
    isApplePrivateRelayEmail,
    createRegistrationPayload,
    handleOAuthError,
    supabase,
  } = useOAuthRegistration(provider);

  // Hook para verificación de código
  const {
    handleCodeVerification,
    handleResend,
    formatMMSS,
    remaining,
    canResend,
    resendLoading,
  } = useCodeVerification(mode, activeIndex, isCurrentStepValid, () => {
    setShowSuccessDialog(true);
  });

  // Hook para navegación post-registro
  const { handleConfirmAndNavigate } = useRegistrationNavigation(mode);

  const [isFinalActionLoading, setIsFinalActionLoading] = useState(false);

  // ===== REFS PARA FUNCIONES ESTABLES =====
  // Usar refs para funciones que no cambian pero se usan en callbacks
  const handleButtonClickRef = useRef(handleButtonClick);
  const setActiveIndexRef = useRef(setActiveIndex);
  const setShowSuccessDialogRef = useRef(setShowSuccessDialog);
  const setServerErrorRef = useRef(setServerError);

  // Actualizar refs cuando cambian las funciones
  useEffect(() => {
    handleButtonClickRef.current = handleButtonClick;
    setActiveIndexRef.current = setActiveIndex;
    setShowSuccessDialogRef.current = setShowSuccessDialog;
    setServerErrorRef.current = setServerError;
  }, [handleButtonClick, setActiveIndex, setShowSuccessDialog, setServerError]);

  // ===== ESTADO PARA APPLE PRIVATE RELAY =====
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [pendingOAuthRegistration, setPendingOAuthRegistration] = useState<PendingOAuthRegistration | null>(null);

  // ===== FUNCIONES DE VALIDACIÓN =====
  
  /**
   * Determina si el paso actual es válido
   * Usa el hook useRegistrationValidation para obtener la validación
   */
  const getCurrentStepValidation = useCallback((stepIndex: number): boolean => {
    return getCurrentStepValidationFromHook(stepIndex);
  }, [getCurrentStepValidationFromHook]);

  // ===== FUNCIONES DE NAVEGACIÓN =====
  
  /**
   * Maneja el click del botón continuar
   */
  const handleContinueClick = useCallback(async () => {
    if (!isCurrentStepValid) return;
    
    // Al salir de Ubicación (paso 1) en modo normal, enviar código de registro
    if (mode === 'normal' && activeIndex === 1) {
      try {
        await sendCode();
        // Si el código se envió exitosamente, continuar al siguiente paso
        handleButtonClickRef.current();
      } catch (error: any) {
        // Manejar error del servidor usando el hook
        handleServerError(error, setActiveIndexRef.current);
        // NO llamar handleButtonClick() si hay error, para que el usuario pueda corregir
      }
    } else {
      // Si no es el paso de enviar código, continuar normalmente
      handleButtonClickRef.current();
    }
  }, [isCurrentStepValid, mode, activeIndex, sendCode, handleServerError]);

  /**
   * Maneja el click del botón "Registrarme" en el paso de verificación de código
   */
  const handleCodeVerificationClick = useCallback(async () => {
    if (!isCurrentStepValid || isFinalActionLoading) {
      return;
    }

    setIsFinalActionLoading(true);
    try {
      await handleCodeVerification();
    } finally {
      setIsFinalActionLoading(false);
    }
  }, [isCurrentStepValid, isFinalActionLoading, handleCodeVerification]);




  // ===== EFECTOS =====
  
  // Efecto para manejar la validación del paso actual
  useEffect(() => {
    const currentValidation = getCurrentStepValidation(activeIndex);
    setIsCurrentStepValid(currentValidation);
  }, [activeIndex, getCurrentStepValidation, version]);



  // ===== FUNCIONES PARA APPLE PRIVATE RELAY =====
  
  /**
   * Continúa el registro OAuth con el email proporcionado por el usuario
   * Solo para Apple Private Relay - reemplaza el email de Private Relay con el email real
   */
  const continueOAuthRegistrationWithEmail = useCallback(async (email: string) => {
    if (!pendingOAuthRegistration) {
      logger.warn('continueOAuthRegistrationWithEmail called without pendingOAuthRegistration', {
        component: 'RegistrationWrapper',
        action: 'continueOAuthRegistrationWithEmail',
      });
      return;
    }

    try {
      const { user, authUserId, originalEmail } = pendingOAuthRegistration;

      // Validar campos requeridos
      if (!reg.phoneNumber || !reg.departmentId || !reg.municipalityId || !reg.documentType || !reg.documentNumber) {
        logger.warn('Missing required fields for OAuth registration', {
          component: 'RegistrationWrapper',
          action: 'continueOAuthRegistrationWithEmail',
          missingFields: {
            phoneNumber: !reg.phoneNumber,
            departmentId: !reg.departmentId,
            municipalityId: !reg.municipalityId,
            documentType: !reg.documentType,
            documentNumber: !reg.documentNumber,
          },
        });
        return;
      }

      // Normalizar provider OAuth
      const normalizedProvider = normalizeOAuthProvider(user);

      // ✨ Construir fullName usando el email ORIGINAL de Supabase (no el del modal)
      // El email del modal solo se usará para el campo email del payload
      const fullName = buildFullName(user, originalEmail);

      // Validar fullName
      if (!validateFullName(fullName)) {
        toast.show({
          severity: 'error',
          summary: 'Error',
          detail: 'No se pudo obtener el nombre. Por favor, completa el formulario con tu información.',
        });
        return;
      }

      // Crear payload con el email real (del modal)
      const registrationPayload = createRegistrationPayload(fullName, email, authUserId);

      const result = await registerOAuth(normalizedProvider, registrationPayload);

      // Verificar éxito
      const isSuccess = result.success ?? !!result.profile;

      if (isSuccess) {
        // Actualizar email y metadata de Supabase
        await supabase.auth.updateUser({
          email: email, // Actualizar el email principal
          data: {
            profile_completed: true,
            email_real: email, // Guardar también en metadata como respaldo
          },
        });

        // Mostrar modal de éxito
        setShowSuccessDialogRef.current(true);
        // Limpiar estados
        setPendingOAuthRegistration(null);
      } else {
        // Manejar error del resultado
        const errorMessage = result.message ?? 'Error al completar el registro. Por favor, intenta de nuevo.';
        logger.error('OAuth registration failed', {
          component: 'RegistrationWrapper',
          action: 'continueOAuthRegistrationWithEmail',
          error: errorMessage,
          provider: normalizeOAuthProvider(user),
        });
        handleOAuthError({ message: errorMessage } as any, setServerErrorRef.current, setActiveIndexRef.current);
      }
    } catch (error: any) {
      logger.error('Error in continueOAuthRegistrationWithEmail', {
        component: 'RegistrationWrapper',
        action: 'continueOAuthRegistrationWithEmail',
        error: error?.message ?? error,
      });
      handleOAuthError(error, setServerErrorRef.current, setActiveIndexRef.current);
    }
  }, [pendingOAuthRegistration, normalizeOAuthProvider, buildFullName, validateFullName, createRegistrationPayload, registerOAuth, supabase, toast, handleOAuthError]);

  /**
   * Maneja la confirmación del modal de email
   * Solo para Apple Private Relay - reemplaza el email de Private Relay con el email real del usuario
   */
  const handleEmailModalConfirm = useCallback((email: string) => {
    setShowEmailModal(false);
    // Continuar con el registro usando el email real (reemplaza el Private Relay)
    continueOAuthRegistrationWithEmail(email);
  }, [continueOAuthRegistrationWithEmail]);

  // ===== RENDERIZADO CONDICIONAL =====
  
  /**
   * Maneja el registro OAuth cuando está en modo social
   */
  const handleOAuthRegistration = useCallback(async () => {
    if (!isCurrentStepValid) {
      return;
    }

    try {
      // Validar y obtener usuario de Supabase
      const userData = await getSupabaseUser();
      if (!userData) {
        logger.warn('Failed to get Supabase user for OAuth registration', {
          component: 'RegistrationWrapper',
          action: 'handleOAuthRegistration',
        });
        return;
      }

      const { user, userEmail, authUserId } = userData;

      // Validar campos requeridos
      if (!reg.phoneNumber || !reg.departmentId || !reg.municipalityId || !reg.documentType || !reg.documentNumber) {
        logger.warn('Missing required fields for OAuth registration', {
          component: 'RegistrationWrapper',
          action: 'handleOAuthRegistration',
          missingFields: {
            phoneNumber: !reg.phoneNumber,
            departmentId: !reg.departmentId,
            municipalityId: !reg.municipalityId,
            documentType: !reg.documentType,
            documentNumber: !reg.documentNumber,
          },
        });
        return;
      }

      // Normalizar provider OAuth
      const normalizedProvider = normalizeOAuthProvider(user);

      // ✨ Detectar si es Apple Private Relay
      const isPrivateRelay = normalizedProvider === 'apple' && isApplePrivateRelayEmail(userEmail);

      if (isPrivateRelay) {
        // Guardar datos para continuar después, incluyendo el email original para construir el nombre
        setPendingOAuthRegistration({ user, authUserId, originalEmail: userEmail });
        // Mostrar modal para solicitar correo real
        setShowEmailModal(true);
        return; // Detener aquí, no continuar con el registro
      }

      // Construir fullName
      const fullName = buildFullName(user, userEmail);

      // Validar fullName
      if (!validateFullName(fullName)) {
        logger.warn('Invalid fullName for OAuth registration', {
          component: 'RegistrationWrapper',
          action: 'handleOAuthRegistration',
          fullName,
          userEmail,
        });
        toast.show({
          severity: 'error',
          summary: 'Error',
          detail: 'No se pudo obtener el nombre. Por favor, completa el formulario con tu información.',
        });
        return;
      }

      // ✨ MEJORA: Transacción atómica con rollback
      // 1. Registrar en backend PRIMERO
      const registrationPayload = createRegistrationPayload(fullName, userEmail, authUserId);
      const result = await registerOAuth(normalizedProvider, registrationPayload);

      // Verificar éxito del registro en backend
      const isSuccess = result.success ?? !!result.profile;

      if (!isSuccess) {
        logger.error('OAuth registration failed', {
          component: 'RegistrationWrapper',
          action: 'handleOAuthRegistration',
          error: result.message,
          provider: normalizedProvider,
        });
        // Usar handleOAuthError para mapear errores y regresar al paso correcto
        const errorToHandle = result.message 
          ? { message: result.message } as any
          : new Error('Error al completar el registro. Por favor, intenta de nuevo.');
        handleOAuthError(errorToHandle, setServerErrorRef.current, setActiveIndexRef.current);
        return;
      }

      // ✨ MEJORA 3: NO actualizar profile_completed aquí
      // Se actualizará después de sincronización exitosa en handleConfirmAndNavigate
      // Esto evita race conditions donde el usuario cierra el navegador antes de confirmar
      
      // Todo fue exitoso - mostrar modal de éxito
      // ⚠️ NO sincronizar OAuth aquí - se hará en handleConfirmAndNavigate para evitar redirección prematura
      // ⚠️ NO actualizar profile_completed aquí - se hará después de sincronización exitosa
      setShowSuccessDialogRef.current(true);
    } catch (error: any) {
      // ✨ MEJORA: Manejar sesión expirada
      if (error?.requiresReauth) {
        toast.show({
          severity: 'warn',
          summary: 'Sesión expirada',
          detail: 'Tu sesión ha expirado. Por favor, vuelve a autenticarte.',
        });
        
        // Redirigir a login-options para reautenticación
        router.push('/login-options?error=session_expired');
        return;
      }

      logger.error('Error in handleOAuthRegistration', {
        component: 'RegistrationWrapper',
        action: 'handleOAuthRegistration',
        error: error?.message ?? error,
      });
      // Usar handleOAuthError para mapear errores y regresar al paso correcto
      // Esto permite que errores de documento regresen al paso 0 (input de documento) con el error aplicado
      handleOAuthError(error, setServerErrorRef.current, setActiveIndexRef.current);
    }
  }, [
    isCurrentStepValid,
    getSupabaseUser,
    reg,
    normalizeOAuthProvider,
    isApplePrivateRelayEmail,
    buildFullName,
    validateFullName,
    createRegistrationPayload,
    registerOAuth,
    supabase,
    toast,
    router,
    setPendingOAuthRegistration,
    setShowEmailModal,
    handleOAuthError,
  ]);



  // ===== RENDERIZADO PRINCIPAL =====
  
  return (
    <main className={styles.container} aria-label="Formulario de registro">
      {/* Contenedor de progreso con pasos personalizados - SOLO LECTURA */}
      <RegistrationSteps
        activeIndex={activeIndex}
        mode={mode}
        totalSteps={STEPS_COUNT}
      />

      {/* Contenido de los pasos */}
      {/* ✅ OPTIMIZADO: Pre-renderizar todos los pasos con transiciones CSS */}
      <section className={styles.stepsContent} aria-label="Contenido del formulario de registro">
      {React.Children.map(children, (child, index) => {
          // Determinar si este paso está activo
          const isActive = index === activeIndex;
          
        // Si es el paso 0 (PersonalInformation) y hay un serverError, pasarle el error
          let enhancedChild = child;
          if (index === 0 && serverError?.step === 0 && React.isValidElement(child)) {
            enhancedChild = React.cloneElement(child, {
            serverError: serverError,
            onErrorHandled: clearServerError
          } as any);
        }
          
          // Envolver cada child en un contenedor con clases para transiciones
          // Usar un key único basado en el contenido del child en lugar del índice
          const childKey = React.isValidElement(child) && child.key 
            ? `step-${child.key}` 
            : `step-content-${index}`;
          
          return (
            <section
              key={childKey}
              className={`${styles.step} ${isActive ? styles.stepActive : styles.stepHidden}`}
              aria-label={`Paso ${index + 1} de ${STEPS_COUNT}`}
              aria-hidden={!isActive}
            >
              {enhancedChild}
            </section>
          );
      })}
      </section>
      
      {/* Renderizado condicional de botones */}
      <RegistrationButtons
        mode={mode}
        activeIndex={activeIndex}
        isCurrentStepValid={isCurrentStepValid}
        onOAuthRegistration={handleOAuthRegistration}
        oauthLoading={oauthLoading}
        onCodeVerification={handleCodeVerificationClick}
        finalActionLoading={isFinalActionLoading}
        onResend={handleResend}
        canResend={canResend}
        resendLoading={resendLoading}
        resendLabel={canResend ? "Reenviar código" : `Reenviar código (${formatMMSS(remaining)})`}
        onContinue={handleContinueClick}
      />

      {/* Dialog de éxito */}
      <SuccessDialog
        visible={showSuccessDialog}
        onHide={() => setShowSuccessDialog(false)}
        onConfirm={handleConfirmAndNavigate}
      />

      {/* Modal de correo para Apple Private Relay */}
      <EmailModal
        visible={showEmailModal}
        onConfirm={handleEmailModalConfirm}
      />
    </main>
  );
};
