import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import { Dispersion } from "@/store/validities/validitySlice";

// Datos de informacionMunicipal serializados (sin clase)
export interface MunicipalInformationData {
  validity: number;
  liquidationNumber: number;
  invoiceCode: string;
  totalTransit: number;
  totalConsortium: number;
  transitSystem: number;
  plate: string;
  registrationMunicipality: string;
  observation: string;
  // ✨ NUEVO: Dispersiones originales de la API de tránsito
  // Si está presente, se usarán estas dispersiones en lugar de construirlas manualmente
  dispersion?: Dispersion[];
}

export interface CartItemSummary {
  id: string; // unique entityType:entityId:validityId
  name: string; // title of validity
  price: number; // amount
  category: "vehicle" | "document"; // maintain compatibility
  entityType?: "vehicle" | "property";
  entityId?: string;
  validityId?: string;
  date?: string | null;
  // Datos adicionales para Tran. Municipal
  municipalInformation?: MunicipalInformationData[]; // Datos completos de la API
  idParametro?: number;
  idCliente?: number; // id_client_sci
  department?: string; // Para obtener idParametro e idCliente
  plate?: string; // Placa del vehículo
  // ✨ NUEVO: Información adicional del vehículo para vehículos efímeros
  municipality?: string; // Municipio del vehículo
  make?: string; // Marca del vehículo
  model?: string; // Modelo/año del vehículo
  type?: string; // Tipo/clase del vehículo
  displacement?: string; // Cilindrada del vehículo
}

export interface PaymentMethod {
  id: string;
  name: string;
  icon: string;
}

interface CartSummaryState {
  items: CartItemSummary[];
  total: number;
  selectedPaymentMethod: PaymentMethod | null;
}

const initialState: CartSummaryState = {
  items: [],
  total: 0,
  selectedPaymentMethod: {
    id: "pse",
    name: "PSE",
    icon: "/imgs/pse-seeklogo 3.svg",
  },
};

const cartSlice = createSlice({
  name: "cartSummary",
  initialState,
  reducers: {
    addItem: (state, action: PayloadAction<CartItemSummary>) => {
      const exists = state.items.some((it) => it.id === action.payload.id);
      if (exists) return;
      state.items.push(action.payload);
      state.total = state.items.reduce((acc, it) => acc + (it.price ?? 0), 0);
    },
    removeItem: (state, action: PayloadAction<string>) => {
      state.items = state.items.filter((it) => it.id !== action.payload);
      state.total = state.items.reduce((acc, it) => acc + (it.price ?? 0), 0);
    },
    setSummary: (state, action: PayloadAction<CartSummaryState>) => {
      state.items = action.payload.items;
      state.total = action.payload.total;
    },
    clearSummary: (state) => {
      state.items = [];
      state.total = 0;
    },
    setPaymentMethod: (state, action: PayloadAction<PaymentMethod>) => {
      state.selectedPaymentMethod = action.payload;
    },
    updateItemPrice: (state, action: PayloadAction<{ id: string; price: number }>) => {
      const item = state.items.find((it) => it.id === action.payload.id);
      if (item) {
        item.price = action.payload.price;
        // Recalcular el total después de actualizar el precio
        state.total = state.items.reduce((acc, it) => acc + (it.price ?? 0), 0);
      }
    },
  },
});

export const { addItem, removeItem, setSummary, clearSummary, setPaymentMethod, updateItemPrice } = cartSlice.actions;
export default cartSlice.reducer;

// Selectors
export const selectCartItems = (state: { cartSummary: CartSummaryState }) => state.cartSummary.items;
export const selectCartCount = (state: { cartSummary: CartSummaryState }) => state.cartSummary.items.length;
export const selectCartTotal = (state: { cartSummary: CartSummaryState }) => state.cartSummary.total;

