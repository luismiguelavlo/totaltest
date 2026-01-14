"use client";
import styles from "./page.module.scss";
import React, { useRef, useState, useEffect } from "react";
import { Navbar } from "@/components/commons/navbar/Navbar";
import { InputText } from "primereact/inputtext";
import { Button } from "primereact/button";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import formStyles from "../_components/shared/Form.module.scss";
import { useValidation } from "../_components/validation-context/ValidationContext";
import { verificationCodeSchema } from "../_components/schemas/verification-code.schema";
import { useEmailCodeAuth, useResendOtp } from "@/hooks";
import { useDispatch } from "react-redux";
import { AppDispatch } from "@/store/store";
import { checkAuthStatusUseCaseThunk, invalidateAuthCache } from "@/store/slices/auth.slice";
import { useToast } from "@/contexts/ToastProvider";

// Constantes para evitar magic numbers
const CODE_LENGTH = 6;
const MAX_INDEX = CODE_LENGTH - 1;

// Esquema refactorizado (string plano), mantenemos comportamiento actual
const codeVerificationSchema = verificationCodeSchema(6);

// Tipo inferido del esquema
type VerificationCodeFormData = z.infer<typeof codeVerificationSchema>;

export default function VerificationCode() {
  // IDs únicos para cada input (no usar índices como keys)
  const inputIds = useRef<string[]>([
    'verification-code-input-0',
    'verification-code-input-1',
    'verification-code-input-2',
    'verification-code-input-3',
    'verification-code-input-4',
    'verification-code-input-5',
  ]);
  
  const [values, setValues] = useState<string[]>(Array(CODE_LENGTH).fill(""));
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const router = useRouter();
  const searchParams = useSearchParams();
  const emailParam = searchParams.get('email');
  const { setStepValid } = useValidation();
  const [remaining, setRemaining] = useState<number>(60); // 10 minutos en segundos
  const [canResend, setCanResend] = useState<boolean>(false);
  const { verifyCode } = useEmailCodeAuth();
  const { loading: resendLoading, resend } = useResendOtp();
  const dispatch = useDispatch<AppDispatch>();
  const toast = useToast();

  // React Hook Form con validación Zod
  const {
    handleSubmit,
    formState: { errors, isValid },
    setValue,
    trigger,
  } = useForm<VerificationCodeFormData>({
    resolver: zodResolver(codeVerificationSchema),
    mode: "onChange", // Validación en tiempo real
    defaultValues: {
      code: "",
    },
  });

  // Exponer el estado de validación globalmente usando useEffect
  useEffect(() => {
    setStepValid("codeVerification", isValid);
  }, [isValid, setStepValid]);

  // Temporizador para habilitar "Reenviar código" tras 10 minutos
  useEffect(() => {
    if (canResend) return; // ya habilitado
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
  }, [canResend]);

  const formatMMSS = (totalSeconds: number) => {
    const mm = Math.floor(totalSeconds / 60).toString().padStart(2, "0");
    const ss = (totalSeconds % 60).toString().padStart(2, "0");
    return `${mm}:${ss}`;
  };

  /**
   * Traduce mensajes de éxito del API a español
   */
  const translateResendSuccessMessage = (message: string): string => {
    if (message?.includes('Verification code resent to email successfully') || 
        message?.includes('resent to email successfully')) {
      return 'Código de verificación reenviado al correo electrónico exitosamente.';
    }
    
    // Si el mensaje ya está en español o no necesita traducción, retornarlo tal cual
    return message ?? 'Código de verificación reenviado exitosamente.';
  };

  const handleResend = async () => {
    if (!canResend || !emailParam) return;
    try {
      const result = await resend(emailParam);
      setCanResend(false);
      setRemaining(60);
      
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
      
      toast.show({
        severity: 'error',
        summary: 'Error',
        detail: errorMessage,
      });
    }
  };

  // Función para actualizar valores y validar
  const updateValuesAndValidate = (newValues: string[]) => {
    setValues(newValues);
    setValue("code", newValues.join(""));
    // Trigger validation después de actualizar
    setTimeout(() => trigger("code"), 0);
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    idx: number
  ) => {
    const val = e.target.value.replace(/\D/g, "");
    let newValues = [...values];

    // Si se pega un string de 6 dígitos
    if (val.length === 6) {
      newValues = val.split("");
      updateValuesAndValidate(newValues);
      const lastInput = inputs.current[5] as HTMLInputElement;
      if (lastInput) {
        lastInput.focus();
      }
      return;
    }

    // Solo un dígito por input
    newValues[idx] = val.slice(0, 1);
    updateValuesAndValidate(newValues);

    // Avanza al siguiente input si se ingresó un número
    if (val && idx < MAX_INDEX) {
      const nextInput = inputs.current[idx + 1] as HTMLInputElement;
      if (nextInput) {
        nextInput.focus();
      }
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const paste = e.clipboardData.getData("text").replace(/\D/g, "");
    const sliced = paste.slice(0, CODE_LENGTH); // Tomar solo los primeros CODE_LENGTH dígitos

    if (sliced.length > 0) {
      const newValues = [...values];
      sliced.split("").forEach((char, index) => {
        if (index < CODE_LENGTH) {
          newValues[index] = char;
        }
      });
      updateValuesAndValidate(newValues);

      // Enfocar el siguiente input vacío o el último
      const nextIndex = Math.min(sliced.length, MAX_INDEX);
      const nextInput = inputs.current[nextIndex] as HTMLInputElement;
      if (nextInput) {
        nextInput.focus();
      }

      e.preventDefault();
    }
  };

  const handleKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    idx: number
  ) => {
    if (e.key === "Backspace" && !values[idx] && idx > 0) {
      const prevInput = inputs.current[idx - 1] as HTMLInputElement;
      if (prevInput) {
        prevInput.focus();
      }
    }
  };

  /**
   * Traduce mensajes de error OTP a español
   */
  const translateOTPErrorMessage = (message: string): string => {
    const defaultMessage = 'El código ingresado es incorrecto o ha expirado. Por favor, verifica e intenta de nuevo.';
    
    if (message.includes('Invalid or expired OTP') || message.includes('Invalid or expired')) {
      return defaultMessage;
    }
    
    return message;
  };

  /**
   * Extrae el mensaje de error del formato del backend con prioridades
   */
  const extractVerificationErrorMessage = (error: any): string => {
    const defaultMessage = 'El código ingresado es incorrecto o ha expirado. Por favor, verifica e intenta de nuevo.';
    
    // Extraer mensaje con prioridad:
    // 1. errors[0] desde responseData (preservado por AuthenticationError)
    // 2. status.message desde responseData
    // 3. message desde responseData
    // 4. errors[0] desde response.data (compatibilidad con estructura original)
    // 5. status.message desde response.data
    // 6. message desde response.data
    // 7. message del error (AuthenticationError, AppError, etc.)
    // 8. Default
    const errorMessage =
      (error?.responseData?.errors && Array.isArray(error.responseData.errors) && error.responseData.errors.length > 0
        ? error.responseData.errors[0]
        : null) ??
      error?.responseData?.status?.message ??
      error?.responseData?.message ??
      (error?.response?.data?.errors && Array.isArray(error.response.data.errors) && error.response.data.errors.length > 0
        ? error.response.data.errors[0]
        : null) ??
      error?.response?.data?.status?.message ??
      error?.response?.data?.message ??
      error?.message ??
      defaultMessage;
    
    return translateOTPErrorMessage(errorMessage);
  };

  /**
   * Maneja la verificación del código y la navegación
   */
  const handleCodeVerification = async (email: string, code: string) => {
    // 1. Verificar código (esto establece la sesión en el backend)
    await verifyCode(email, code);
    
    // 2. Invalidar cache para forzar nueva verificación
    dispatch(invalidateAuthCache());
    
    // 3. Actualizar Redux con el estado de autenticación
    // Esto sincroniza el estado de Redux con la sesión del backend
    await dispatch(checkAuthStatusUseCaseThunk()).unwrap();
    
    // 4. Navegar solo después de que Redux esté actualizado
    router.push("/general");
  };

  // Handler para submit del formulario
  const [isSubmitting, setIsSubmitting] = useState(false);

  const onSubmit = async (data: VerificationCodeFormData) => {
    if (!emailParam || isSubmitting) {
      return;
    }

    setIsSubmitting(true);
    
    try {
      await handleCodeVerification(emailParam, data.code);
    } catch (error: any) {
      const errorMessage = extractVerificationErrorMessage(error);
      toast.show({
        severity: 'error',
        summary: 'Error de verificación',
        detail: errorMessage,
      });
      setIsSubmitting(false);
    }
  };

  const handleBack = () => {
    router.back();
  };

  return (
     <>
      <Navbar
        showTitle={true}
        showButtonBack={true}
        showButtonRight={false}
        showMenu={false}
        showCalendar={false}
        showShoppingCart={false}
        showInfo={false}
        showRefresh={false}
        title="Código de verificación"
        onBack={handleBack}
      />
       <main className={`main-container`}>
        <p className="title">
          {`Ingresa el código de verificación enviado a ${emailParam ?? 'tu correo'}`}
        </p>
        
        <form onSubmit={handleSubmit(onSubmit)} className={styles.form}>
          <div className={styles.codeContainer}>
            {values.map((val, idx) => (
              <InputText
                key={inputIds.current[idx]}
                ref={(el: HTMLInputElement | null) => {
                  if (el) {
                    inputs.current[idx] = el;
                  }
                }}
                className={`inputCode ${val ? 'filled' : ''}`}
                value={val}
                onChange={(e) => handleChange(e, idx)}
                onPaste={handlePaste}
                onKeyDown={(e) => handleKeyDown(e, idx)}
                maxLength={1}
                inputMode="numeric"
                autoComplete="off"
                style={{ textAlign: "center" }}
              />
            ))}
          </div>
          
          {errors.code && (
            <span className={formStyles.errorMessagecode}>
              {errors.code.message}
            </span>
          )}
          
          <div className="buttons">
            <Button
              type="submit"
              className={`p-button-primary ${styles.customeButton}`}
              label={isSubmitting ? "Ingresando..." : "Ingresar"}
              disabled={!isValid || isSubmitting}
              loading={isSubmitting}
            />
            <Button
              type="button"
              className={`p-button-secondary ${styles.customeButton}`}
              label={canResend ? "Reenviar código" : `Reenviar código (${formatMMSS(remaining)})`}
              disabled={!canResend || resendLoading}
              onClick={handleResend}
            />
          </div>
        </form>
    </main>
    </>
  );
}
