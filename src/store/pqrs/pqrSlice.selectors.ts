/**
 * Selectores para el slice de PQRs
 * 
 * Este archivo se separa del slice principal para evitar dependencias circulares.
 * Los selectores necesitan RootState, que se define en store.ts después de importar los slices.
 */

import { RootState } from "@/store/store";

// ===== SELECTORS =====
export const selectInProgressPQRs = (state: RootState) => state.pqrs.inProgressPQRs;
export const selectSolvedPQRs = (state: RootState) => state.pqrs.solvedPQRs;
export const selectAllPQRs = (state: RootState) => [
  ...state.pqrs.inProgressPQRs,
  ...state.pqrs.solvedPQRs,
];
export const selectPQRById = (id: string) => (state: RootState) => {
  const allPQRs = [...state.pqrs.inProgressPQRs, ...state.pqrs.solvedPQRs];
  return allPQRs.find(pqr => pqr.id === id);
};
export const selectPQRLoading = (state: RootState) => state.pqrs.loading;
export const selectPQRError = (state: RootState) => state.pqrs.error;

