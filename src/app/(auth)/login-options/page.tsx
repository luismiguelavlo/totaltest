"use client";
import { Button } from "primereact/button";
import styles from "./page.module.scss";
import React, { useState, useCallback, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth, useEmailCodeAuth, useOAuthStateManager, useStorage } from "@/hooks";
import { InputText } from "primereact/inputtext";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useToast } from "@/contexts/ToastProvider";
import { PasswordGate } from "./_components/PasswordGate";
import { SocialAuthButtons } from "./_components/SocialAuthButtons";
import { useDispatch } from "react-redux";
import { clear } from "@/store/registration/registrationSlice";
import { extractLoginErrorMessage } from "@/utils/login-error-extractor";
import { emailOnlySchema, type EmailOnlyFormData } from "@/app/(auth)/_components/schemas/email-only.schema";
import { initiateOAuthAuth } from "@/utils/oauth-helpers";

const STORAGE_KEY = 'login-access-granted';
const STORAGE_EXPIRY_KEY = 'login-access-expiry';

type OAuthLoadingState = {
  google: boolean;
  facebook: boolean;
  apple: boolean;
};

const INITIAL_OAUTH_LOADING_STATE: OAuthLoadingState = {
  google: false,
  facebook: false,
  apple: false,
};

export default function LoginOptionsPage() {
  const [hasAccess, setHasAccess] = useState<boolean | null>(null);
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [isRouteLoading, setIsRouteLoading] = useState(false);
  const [oauthLoadingState, setOAuthLoadingState] = useState<OAuthLoadingState>(
    INITIAL_OAUTH_LOADING_STATE
  );
  
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setGuestMode } = useAuth();
  const { loading, sendCode } = useEmailCodeAuth();
  const toast = useToast();
  const dispatch = useDispatch();

  // Detectar si viene de registro con error de email
  const emailError = searchParams.get('emailError');
  const emailFromParams = searchParams.get('email') ?? '';
  const fromRegister = searchParams.get('from') === 'register';

  // ✅ Mejor práctica: Usar useStorage hook para manejo seguro de sessionStorage
  const [hasAccessValue, , removeAccessValue, isStorageAvailable] = useStorage(STORAGE_KEY, 'sessionStorage');
  const [expiryTime, , removeExpiryTime] = useStorage(STORAGE_EXPIRY_KEY, 'sessionStorage');

  // Verificar acceso basado en storage
  useEffect(() => {
    // Si storage no está disponible (modo privado), permitir acceso por defecto
    if (!isStorageAvailable) {
      setHasAccess(true);
      return;
    }

    if (hasAccessValue === 'true' && expiryTime) {
      const expiry = Number.parseInt(expiryTime, 10);
      // ✅ Validación: Verificar que expiry no sea NaN
      if (!Number.isNaN(expiry) && Date.now() < expiry) {
        setHasAccess(true);
        return;
      } else {
        // Expiró, limpiar storage
        removeAccessValue();
        removeExpiryTime();
      }
    }
    
    setHasAccess(false);
  }, [hasAccessValue, expiryTime, isStorageAvailable, removeAccessValue, removeExpiryTime]);

  // Configuración de React Hook Form
  const {
    register,
    formState: { errors, isValid },
    watch,
    setError,
    setValue,
  } = useForm<EmailOnlyFormData>({
    resolver: zodResolver(emailOnlySchema),
    mode: "onChange",
    defaultValues: {
      // ✅ Mejor práctica: Normalización Unicode para toLowerCase
      email: emailFromParams ? emailFromParams.normalize('NFD').toLowerCase() : '',
    } as EmailOnlyFormData,
  });

  const emailValue = watch("email");

  // Aplicar error de email si viene de registro
  useEffect(() => {
    if (emailError && fromRegister) {
      setIsRegisterMode(true);
      
      if (emailFromParams) {
        // ✅ Mejor práctica: Normalización Unicode para toLowerCase
        setValue('email', emailFromParams.normalize('NFD').toLowerCase());
      }
      
      setError('email', {
        type: 'server',
        message: emailError
      });
      
      setTimeout(() => {
        const emailInput = document.querySelector('input[type="email"], input[name="email"], input[placeholder*="correo" i], input[placeholder*="email" i]') as HTMLElement;
        if (emailInput) {
          // ✅ Mejor práctica: Fallback para scrollIntoView en navegadores que no soportan opciones
          try {
            if ('scrollBehavior' in document.documentElement.style) {
              emailInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
            } else {
              // Fallback para navegadores antiguos
              emailInput.scrollIntoView();
            }
          } catch {
            // Si falla, intentar scroll manual
            emailInput.scrollIntoView();
          }
          emailInput.focus();
          
          setTimeout(() => {
            const newParams = new URLSearchParams(searchParams.toString());
            newParams.delete('emailError');
            newParams.delete('from');
            if (emailFromParams) {
              newParams.set('email', emailFromParams);
            }
            const urlParams = newParams.toString();
            const newUrl = urlParams ? `?${urlParams}` : '';
            router.replace(`/login-options${newUrl}`, { scroll: false });
          }, 100);
        }
      }, 200);
    }
  }, [emailError, fromRegister, emailFromParams, setError, setValue, searchParams, router]);

  // Limpiar store de registro cuando se regresa desde personal-information
  useEffect(() => {
    if (fromRegister && !emailError) {
      dispatch(clear());
    }
  }, [fromRegister, emailError, dispatch]);

  // Manejar errores de OAuth desde URL params
  useEffect(() => {
    const errorParam = searchParams.get('error');
    
    if (errorParam) {
      setOAuthLoadingState({ google: false, facebook: false, apple: false });
      
      if (errorParam === 'access_denied' || errorParam === 'user_cancelled') {
        toast.show({
          severity: 'warn',
          summary: 'Autenticación cancelada',
          detail: 'Has cancelado el proceso de autenticación.',
        });
      } else if (errorParam === 'auth_failed') {
        toast.show({
          severity: 'error',
          summary: 'Error de autenticación',
          detail: 'No se pudo completar la autenticación. Por favor, intenta de nuevo.',
        });
      }
      
      const newParams = new URLSearchParams(searchParams.toString());
      newParams.delete('error');
      const urlParams = newParams.toString();
      const newUrl = urlParams ? `?${urlParams}` : '';
      router.replace(`/login-options${newUrl}`, { scroll: false });
    }
  }, [searchParams, router, toast]);

  // Hook para gestionar estados de carga OAuth (mantiene lógica compleja)
  useOAuthStateManager({
    loadingState: oauthLoadingState,
    setLoadingState: setOAuthLoadingState,
  });

  // Handlers para navegación
  const handleContinueWithoutLogin = useCallback(() => {
    setGuestMode();
    if (isRouteLoading) {
      return;
    }
    setIsRouteLoading(true);
    router.push('/general?mode=guest');
  }, [setGuestMode, router, isRouteLoading]);

  const handleRegisterClick = useCallback(() => {
    setIsRegisterMode(true);
  }, []);

  const handleLoginClick = useCallback(() => {
    setIsRegisterMode(false);
  }, []);

  // Funciones auxiliares para renderizado
  const getButtonLabel = useCallback((loading: boolean, registerText: string, loginText: string) => {
    if (loading) {
      return isRegisterMode ? `Registrando...` : "Ingresando...";
    }
    return isRegisterMode ? registerText : loginText;
  }, [isRegisterMode]);

  // Función para manejar el click del botón principal
  const handleMainButtonClick = useCallback(async () => {
    if (!emailValue || !isValid) {
      return;
    }
    
    if (isRegisterMode) {
      if (isRouteLoading) {
        return;
      }
      setIsRouteLoading(true);
      router.push(`/register?email=${encodeURIComponent(emailValue)}`);
      return;
    }
    
    try {
      await sendCode(emailValue);
      setIsRouteLoading(true);
      router.push(`/verification-code?email=${encodeURIComponent(emailValue)}`);
    } catch (error: any) {
      const errorMessage = extractLoginErrorMessage(error);
      toast.show({
        severity: 'error',
        summary: 'Error',
        detail: errorMessage,
      });
      setIsRouteLoading(false);
    }
  }, [emailValue, isValid, isRegisterMode, router, sendCode, toast, isRouteLoading]);

  // Handlers específicos para cada proveedor OAuth
  const handleGoogleAuth = useCallback(() => {
    setOAuthLoadingState(prev => ({ ...prev, google: true }));
    initiateOAuthAuth('google', 
      (error) => {
        toast.show({
          severity: 'error',
          summary: 'Error de autenticación',
          detail: error,
        });
        setOAuthLoadingState(prev => ({ ...prev, google: false }));
      }
    );
  }, [toast]);

  const handleFacebookAuth = useCallback(() => {
    setOAuthLoadingState(prev => ({ ...prev, facebook: true }));
    initiateOAuthAuth('facebook',
      (error) => {
        toast.show({
          severity: 'error',
          summary: 'Error de autenticación',
          detail: error,
        });
        setOAuthLoadingState(prev => ({ ...prev, facebook: false }));
      }
    );
  }, [toast]);

  const handleAppleAuth = useCallback(() => {
    setOAuthLoadingState(prev => ({ ...prev, apple: true }));
    initiateOAuthAuth('apple',
      (error) => {
        toast.show({
          severity: 'error',
          summary: 'Error de autenticación',
          detail: error,
        });
        setOAuthLoadingState(prev => ({ ...prev, apple: false }));
      }
    );
  }, [toast]);

  // Mostrar PasswordGate si no tiene acceso - Early returns DESPUÉS de todos los hooks
  if (hasAccess === null) {
    return (
      <div className={styles.container}>
        <div className={styles.main}>
          <img className={styles.logo} src="/imgs/logosolo.svg" alt="Login" />
          <p className={styles.title}>Cargando...</p>
        </div>
      </div>
    );
  }

  if (hasAccess === false) {
    return <PasswordGate />;
  }

  return (
    <>
      {/* Header personalizado con botón transparente */}
      <div className={styles.header}>
        <Button
          className="p-button-transparent"
          label="Continuar sin registro"
          onClick={handleContinueWithoutLogin}
        />
      </div>
   
      <div className={styles.container}> 
        <div className={styles.main}>  
          <img className={styles.logo} src="/imgs/logosolo.svg" alt="Login" />
          <p className={styles.title}>
            {isRegisterMode ? "Crea tu cuenta" : "Bienvenido de vuelta"}
          </p>
          
          {/* Botones de autenticación social */}
          <SocialAuthButtons
            onGoogleAuth={handleGoogleAuth}
            onFacebookAuth={handleFacebookAuth}
            onAppleAuth={handleAppleAuth}
            isGoogleLoading={oauthLoadingState.google}
            isFacebookLoading={oauthLoadingState.facebook}
            isAppleLoading={oauthLoadingState.apple}
            isRegisterMode={isRegisterMode}
          />
          
          {/* Separador "O" */}
          <div className={styles.separator}>
            <div className={styles.separatorLine}></div>
            <span className={styles.separatorText}>o</span>
            <div className={styles.separatorLine}></div>
          </div>
          
          <div className={styles.inputContainer}>
            <InputText 
              placeholder="Correo electrónico"
              {...register("email", {
                onChange: (e) => {
                  // ✅ Mejor práctica: Normalización Unicode para toLowerCase
                  const normalized = e.target.value.normalize('NFD');
                  const lowerValue = normalized.toLowerCase();
                  if (e.target.value !== lowerValue) {
                    setValue('email', lowerValue, { shouldValidate: true });
                  }
                }
              })}
              className={`${styles.emailInput} ${errors.email ? "p-invalid" : ""}`}
            />
            {errors.email && (
              <span className={styles.errorMessage}>
                {errors.email.message}
              </span>
            )}
          </div>
         
          <Button 
            className="p-button-primary"
            label={getButtonLabel(loading || isRouteLoading, "Registrarme", "Ingresar")}
            onClick={handleMainButtonClick}
            disabled={!isValid || !emailValue || loading || isRouteLoading}
            loading={loading || isRouteLoading}
          />
          <p className={styles['footer-text']}>
            {isRegisterMode ? "¿Ya tienes una cuenta?" : "¿No tienes una cuenta?"}{" "}
            <button
              type="button"
              className={styles['footer-text-link']}
              onClick={isRegisterMode ? handleLoginClick : handleRegisterClick}
              aria-label={isRegisterMode ? "Cambiar a modo de inicio de sesión" : "Cambiar a modo de registro"}
            >
              {isRegisterMode ? "Ingresa" : "Regístrate"}
            </button>
          </p>
        </div>
      </div>
    </>
  );
}
