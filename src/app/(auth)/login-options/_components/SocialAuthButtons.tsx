"use client";

import React from "react";
import { Button } from "primereact/button";

interface SocialAuthButtonsProps {
  onGoogleAuth: () => void;
  onFacebookAuth: () => void;
  onAppleAuth: () => void;
  isGoogleLoading: boolean;
  isFacebookLoading: boolean;
  isAppleLoading: boolean;
  isRegisterMode: boolean;
}

/**
 * Componente para botones de autenticación social
 * 
 * Renderiza botones para Google, Facebook y Apple con estados de carga
 * y etiquetas dinámicas según el modo (registro o login).
 */
export const SocialAuthButtons: React.FC<SocialAuthButtonsProps> = ({
  onGoogleAuth,
  onFacebookAuth,
  onAppleAuth,
  isGoogleLoading,
  isFacebookLoading,
  isAppleLoading,
  isRegisterMode,
}) => {
  const getSocialButtonLabel = (loading: boolean, registerText: string, loginText: string) => {
    if (loading) {
      return "Cargando...";
    }
    return isRegisterMode ? registerText : loginText;
  };

  return (
    <>
      <Button 
        className="p-button-secondary" 
        label={getSocialButtonLabel(isFacebookLoading, "Registrarse con Facebook", "Ingresar con Facebook")} 
        icon={
          <img 
            src="/imgs/FacebookLogo.svg" 
            alt="Facebook" 
            style={{ width: '24px', height: '24px' }}
          />
        }
        onClick={onFacebookAuth}
        disabled={isFacebookLoading}
      />
      
      <Button 
        className="p-button-secondary" 
        label={getSocialButtonLabel(isGoogleLoading, "Registrarse con Google", "Ingresar con Google")} 
        icon={
          <img 
            src="/imgs/GoogleLogo.svg" 
            alt="Google" 
            style={{ width: '24px', height: '24px' }}
          />
        }
        onClick={onGoogleAuth}
        disabled={isGoogleLoading}
      />
      
      <Button 
        className="p-button-secondary" 
        label={getSocialButtonLabel(isAppleLoading, "Registrarse con Apple", "Ingresar con Apple")} 
        icon={
          <img 
            src="/imgs/AppleLogo.svg" 
            alt="Apple" 
            style={{ width: '24px', height: '24px' }}
          />
        }
        onClick={onAppleAuth}
        disabled={isAppleLoading}
      />
    </>
  );
};

