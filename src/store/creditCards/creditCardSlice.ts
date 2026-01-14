import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import { CreditCard } from "@/types/credit-card.types";

/**
 * Estado de las tarjetas de crédito en Redux
 */
interface CreditCardState {
  cards: CreditCard[];
  loading: boolean;
  error: string | null;
}

/**
 * Estado inicial del slice de tarjetas de crédito
 */
const initialState: CreditCardState = {
  cards: [],
  loading: false,
  error: null,
};

/**
 * Slice de Redux para manejar el estado de las tarjetas de crédito
 * 
 * Sigue los mismos patrones que validitySlice para mantener consistencia
 * con la arquitectura del proyecto.
 */
export const creditCardSlice = createSlice({
  name: "creditCards",
  initialState,
  reducers: {
    /**
     * Establece todas las tarjetas de crédito
     */
    setCards: (state, action: PayloadAction<CreditCard[]>) => {
      state.cards = action.payload;
      state.error = null;
    },

    /**
     * Agrega una nueva tarjeta de crédito
     */
    addCard: (state, action: PayloadAction<CreditCard>) => {
      state.cards.push(action.payload);
      state.error = null;
    },

    /**
     * Elimina una tarjeta de crédito por ID
     */
    removeCard: (state, action: PayloadAction<string>) => {
      state.cards = state.cards.filter(card => card.id !== action.payload);
      state.error = null;
    },

    /**
     * Actualiza una tarjeta de crédito existente
     */
    updateCard: (state, action: PayloadAction<CreditCard>) => {
      const index = state.cards.findIndex(card => card.id === action.payload.id);
      if (index !== -1) {
        state.cards[index] = action.payload;
      }
      state.error = null;
    },

    /**
     * Establece el estado de carga
     */
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.loading = action.payload;
    },

    /**
     * Establece un mensaje de error
     */
    setError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
    },

    /**
     * Carga las tarjetas desde localStorage (para migración)
     */
    loadCardsFromStorage: (state) => {
      try {
        const savedCards = JSON.parse(localStorage.getItem("creditCards") ?? "[]");
        state.cards = savedCards;
        state.error = null;
      } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        console.warn('[creditCardSlice] Error loading cards from localStorage:', errorMessage);
        state.error = "Error al cargar tarjetas desde localStorage";
        state.cards = [];
      }
    },
  },
});

// Exportar las acciones
export const {
  setCards,
  addCard,
  removeCard,
  updateCard,
  setLoading,
  setError,
  loadCardsFromStorage,
} = creditCardSlice.actions;

// Exportar el reducer
export default creditCardSlice.reducer;
