"use client";

import React, { createContext, useContext, useMemo, useRef } from "react";
import { Toast } from "primereact/toast";

type ToastPayload = {
  severity?: "success" | "info" | "warn" | "error";
  summary?: string;
  detail?: string;
  life?: number;
};

type ToastContextValue = {
  show: (payload: ToastPayload) => void;
  clear: () => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const toastRef = useRef<Toast>(null);

  const value = useMemo<ToastContextValue>(() => ({
    show: (payload) => {
      toastRef.current?.show({
        severity: payload.severity ?? "success",
        summary: payload.summary ?? "Acción realizada",
        detail: payload.detail ?? "",
        life: payload.life ?? 4000,
      });
    },
    clear: () => toastRef.current?.clear(),
  }), []);

  return (
    <>
      <Toast 
        ref={toastRef} 
        position="top-center" 
        baseZIndex={1000000000004}
        className="p-toast-responsive"
      />
      <ToastContext.Provider value={value}>{children}</ToastContext.Provider>
    </>
  );
};

export const useToast = (): ToastContextValue => {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast debe usarse dentro de <ToastProvider>");
  }
  return ctx;
};


