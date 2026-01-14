import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import { PQR } from "@/app/lib/types";
import { IN_PROGRESS_PQRS, SOLVED_PQRS } from "@/app/lib/constants";

// ===== TYPES =====
interface PQRState {
  inProgressPQRs: PQR[];
  solvedPQRs: PQR[];
  loading: boolean;
  error: string | null;
}

// ===== INITIAL STATE =====
const initialState: PQRState = {
  inProgressPQRs: IN_PROGRESS_PQRS,
  solvedPQRs: SOLVED_PQRS,
  loading: false,
  error: null,
};

// ===== SLICE =====
const pqrSlice = createSlice({
  name: "pqrs",
  initialState,
  reducers: {
    // Finalizar una PQR (mover de "En Proceso" a "Solucionadas")
    finalizePQR: (state, action: PayloadAction<string>) => {
      const pqrId = action.payload;
      
      // Encontrar la PQR en "En Proceso"
      const pqrToFinalize = state.inProgressPQRs.find(p => p.id === pqrId);
      
      if (pqrToFinalize) {
        // Crear la PQR finalizada con fecha de solución
        const finalizedPQR: PQR = {
          ...pqrToFinalize,
          fechaSolucion: new Date().toLocaleDateString('es-ES', { 
            day: '2-digit', 
            month: 'short', 
            year: 'numeric' 
          }).toUpperCase(),
          respuesta: "Su PQR ha sido resuelta satisfactoriamente. Gracias por contactarnos."
        };

        // Mover de "En Proceso" a "Solucionadas"
        state.inProgressPQRs = state.inProgressPQRs.filter(p => p.id !== pqrId);
        state.solvedPQRs.push(finalizedPQR);
      }
    },

    // Agregar nueva PQR a "En Proceso"
    addInProgressPQR: (state, action: PayloadAction<PQR>) => {
      state.inProgressPQRs.push(action.payload);
    },

    // Actualizar PQR existente
    updatePQR: (state, action: PayloadAction<{ id: string; updates: Partial<PQR> }>) => {
      const { id, updates } = action.payload;
      
      // Buscar en "En Proceso"
      const inProgressIndex = state.inProgressPQRs.findIndex(p => p.id === id);
      if (inProgressIndex !== -1) {
        state.inProgressPQRs[inProgressIndex] = {
          ...state.inProgressPQRs[inProgressIndex],
          ...updates
        };
        return;
      }
      
      // Buscar en "Solucionadas"
      const solvedIndex = state.solvedPQRs.findIndex(p => p.id === id);
      if (solvedIndex !== -1) {
        state.solvedPQRs[solvedIndex] = {
          ...state.solvedPQRs[solvedIndex],
          ...updates
        };
      }
    },

    // Eliminar PQR
    removePQR: (state, action: PayloadAction<string>) => {
      const pqrId = action.payload;
      state.inProgressPQRs = state.inProgressPQRs.filter(p => p.id !== pqrId);
      state.solvedPQRs = state.solvedPQRs.filter(p => p.id !== pqrId);
    },

    // Resetear estado
    resetPQRs: (state) => {
      state.inProgressPQRs = IN_PROGRESS_PQRS;
      state.solvedPQRs = SOLVED_PQRS;
      state.loading = false;
      state.error = null;
    },
  },
});

// ===== EXPORTS =====
export const {
  finalizePQR,
  addInProgressPQR,
  updatePQR,
  removePQR,
  resetPQRs,
} = pqrSlice.actions;

export default pqrSlice.reducer;

