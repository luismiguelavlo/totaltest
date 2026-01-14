import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import { VehicleData } from "@/types/validity.types";

interface VehiclesState {
  items: VehicleData[];
}

const initialState: VehiclesState = {
  items: [],
};

export const vehiclesSlice = createSlice({
  name: "vehicles",
  initialState,
  reducers: {
    addVehicle: (state, action: PayloadAction<VehicleData>) => {
      state.items = [action.payload, ...state.items];
    },
    updateVehicle: (state, action: PayloadAction<VehicleData>) => {
      state.items = state.items.map((v) => (v.id === action.payload.id ? action.payload : v));
    },
    removeVehicle: (state, action: PayloadAction<string>) => {
      state.items = state.items.filter((v) => v.id !== action.payload);
    },
    clearVehicles: (state) => {
      state.items = [];
    },
    updateVehicleValidityDate: (
      state,
      action: PayloadAction<{ vehicleId: string; validityId: string; date: string; manual?: boolean }>
    ) => {
      const { vehicleId, validityId, date, manual } = action.payload;
      const vehicle = state.items.find((v) => v.id === vehicleId);
      if (!vehicle) return;
      vehicle.validities = vehicle.validities.map((val) =>
        val.id === validityId ? { ...val, date, manual: manual ?? val.manual } : val
      );
    },
    setVehicles: (state, action: PayloadAction<VehicleData[]>) => {
      state.items = action.payload;
    },
  },
});

export const { addVehicle, updateVehicle, removeVehicle, clearVehicles, updateVehicleValidityDate, setVehicles } = vehiclesSlice.actions;
export default vehiclesSlice.reducer;


