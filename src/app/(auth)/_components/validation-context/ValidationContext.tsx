"use client";
import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";

type StepKey =
  | "personalInfo"
  | "location"
  | "credentials"
  | "codeVerification"
  | "vehicles"
  | "emailConfirmation"
  | "emailVerification"
  | "newPassword";

type ValidityState = Partial<Record<StepKey, boolean>>;

interface ValidationContextValue {
  setStepValid: (step: StepKey, isValid: boolean) => void;
  getStepValid: (step: StepKey) => boolean;
  version: number;
}

const ValidationContext = createContext<ValidationContextValue | null>(null);

export const useValidation = (): ValidationContextValue => {
  const ctx = useContext(ValidationContext);
  if (!ctx) {
    throw new Error("useValidation must be used within ValidationProvider");
  }
  return ctx;
};

export const ValidationProvider = ({ children }: { children: React.ReactNode }) => {
  // Usamos ref para evitar rerenders globales al actualizar un paso
  const validityRef = useRef<ValidityState>({});
  const [version, setVersion] = useState(0);

  const setStepValid = useCallback((step: StepKey, isValid: boolean) => {
    validityRef.current[step] = isValid;
    // Notificar cambios para que los consumidores reaccionen
    setVersion((v) => v + 1);
  }, []);

  const getStepValid = useCallback((step: StepKey) => {
    return Boolean(validityRef.current[step]);
  }, []);

  const value = useMemo<ValidationContextValue>(() => ({ setStepValid, getStepValid, version }), [setStepValid, getStepValid, version]);

  return <ValidationContext.Provider value={value}>{children}</ValidationContext.Provider>;
};


