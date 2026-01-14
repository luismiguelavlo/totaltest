"use client";
import React from "react";

/**
 * Componente guard que envuelve el contenido
 * 
 * El loading ha sido removido - las redirecciones se manejan directamente
 * por el hook useAuthRedirects sin mostrar overlay de carga.
 */
export const AuthLoadingGuard: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Retornar children directamente sin mostrar loading
  return <>{children}</>;
};

