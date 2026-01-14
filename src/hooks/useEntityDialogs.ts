"use client";

import { useState, useCallback } from "react";

/**
 * Retorno del hook useEntityDialogs
 */
interface UseEntityDialogsReturn {
  showOwnerConfirm: boolean;
  showConfirm: boolean;
  showDelete: boolean;
  showNoMatchesDialog: boolean;
  setShowOwnerConfirm: (show: boolean) => void;
  setShowConfirm: (show: boolean) => void;
  setShowDelete: (show: boolean) => void;
  setShowNoMatchesDialog: (show: boolean) => void;
  resetDialogs: () => void;
}

/**
 * Hook para manejar los estados de los diálogos del componente AddEntitySheet
 * 
 * Encapsula toda la lógica de estados de diálogos incluyendo:
 * - Estados de visibilidad de cada diálogo
 * - Función para resetear todos los diálogos
 * 
 * @returns Objeto con estados y setters de diálogos
 * 
 * @example
 * ```tsx
 * const dialogs = useEntityDialogs();
 * 
 * // Abrir diálogo de confirmación
 * dialogs.setShowOwnerConfirm(true);
 * 
 * // Resetear todos los diálogos
 * dialogs.resetDialogs();
 * ```
 */
export const useEntityDialogs = (): UseEntityDialogsReturn => {
  const [showOwnerConfirm, setShowOwnerConfirm] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [showNoMatchesDialog, setShowNoMatchesDialog] = useState(false);

  // Helper: Resetear estado de todos los diálogos
  const resetDialogs = useCallback(() => {
    setShowOwnerConfirm(false);
    setShowConfirm(false);
    setShowDelete(false);
    setShowNoMatchesDialog(false);
  }, []);

  return {
    showOwnerConfirm,
    showConfirm,
    showDelete,
    showNoMatchesDialog,
    setShowOwnerConfirm,
    setShowConfirm,
    setShowDelete,
    setShowNoMatchesDialog,
    resetDialogs,
  };
};

