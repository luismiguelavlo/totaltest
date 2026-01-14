"use client";

import { useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSelector, useDispatch } from "react-redux";
import { AppDispatch } from "@/store/store";
import {
  finalizePQR,
  addInProgressPQR,
  updatePQR,
  removePQR,
  resetPQRs,
} from "@/store/pqrs/pqrSlice";
import {
  selectInProgressPQRs,
  selectSolvedPQRs,
  selectAllPQRs,
  selectPQRLoading,
  selectPQRError,
} from "@/store/pqrs/pqrSlice.selectors";

// ===== TYPES =====
interface UsePQRReduxReturn {
  inProgressPQRs: ReturnType<typeof selectInProgressPQRs>;
  solvedPQRs: ReturnType<typeof selectSolvedPQRs>;
  allPQRs: ReturnType<typeof selectAllPQRs>;
  loading: ReturnType<typeof selectPQRLoading>;
  error: ReturnType<typeof selectPQRError>;
  handleFinalizePQR: (pqrId: string) => void;
  addPQR: (pqr: any) => void;
  updatePQRById: (id: string, updates: any) => void;
  removePQRById: (id: string) => void;
  resetPQRsState: () => void;
  getPQRById: (id: string) => any;
}

// ===== HOOK =====
export const usePQRRedux = (): UsePQRReduxReturn => {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const searchParams = useSearchParams();

  // Selectors
  const inProgressPQRs = useSelector(selectInProgressPQRs);
  const solvedPQRs = useSelector(selectSolvedPQRs);
  const allPQRs = useSelector(selectAllPQRs);
  const loading = useSelector(selectPQRLoading);
  const error = useSelector(selectPQRError);

  // Actions
  const handleFinalizePQR = useCallback((pqrId: string): void => {
    // Detectar si estamos en modo invitado - buscar en todos los parámetros mode
    const allModes = searchParams.getAll('mode');
    const isGuestMode = allModes.includes('guest');
    
    // Finalizar la PQR en Redux
    dispatch(finalizePQR(pqrId));

    // Navegar según el modo
    if (isGuestMode) {
      // En modo invitado, ir a la búsqueda de tickets
      router.push('/profile/support/ticket-search?mode=guest');
    } else {
      // En modo autenticado, ir a solucionadas
      router.push('/profile/support?mode=solved');
    }
  }, [dispatch, router, searchParams]);

  const addPQR = useCallback((pqr: any): void => {
    dispatch(addInProgressPQR(pqr));
  }, [dispatch]);

  const updatePQRById = useCallback((id: string, updates: any): void => {
    dispatch(updatePQR({ id, updates }));
  }, [dispatch]);

  const removePQRById = useCallback((id: string): void => {
    dispatch(removePQR(id));
  }, [dispatch]);

  const resetPQRsState = useCallback((): void => {
    dispatch(resetPQRs());
  }, [dispatch]);

  const getPQRById = useCallback((id: string) => {
    return allPQRs.find(pqr => pqr.id === id);
  }, [allPQRs]);

  return {
    inProgressPQRs,
    solvedPQRs,
    allPQRs,
    loading,
    error,
    handleFinalizePQR,
    addPQR,
    updatePQRById,
    removePQRById,
    resetPQRsState,
    getPQRById,
  };
};
