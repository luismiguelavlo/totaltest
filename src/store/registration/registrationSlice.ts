import { createSlice, PayloadAction } from "@reduxjs/toolkit";

interface RegistrationState {
  email: string;
  firstName: string;
  lastName: string;
  phoneNumber: string;
  departmentId: number;
  municipalityId: number;
  documentType: string;
  documentNumber: string;
  code: string;
  hasShownVehiclesDialog: boolean;
}

const initialState: RegistrationState = {
  email: "",
  firstName: "",
  lastName: "",
  phoneNumber: "",
  departmentId: 0,
  municipalityId: 0,
  documentType: "",
  documentNumber: "",
  code: "",
  hasShownVehiclesDialog: false,
};

export const registrationSlice = createSlice({
  name: 'registration',
  initialState,
  reducers: {
    setPersonalInfo(state, action: PayloadAction<Partial<Pick<RegistrationState, 'email' | 'firstName' | 'lastName' | 'phoneNumber' | 'documentType' | 'documentNumber'>>>) {
      Object.assign(state, action.payload);
    },
    setLocation(state, action: PayloadAction<Partial<Pick<RegistrationState, 'departmentId' | 'municipalityId'>>>) {
      Object.assign(state, action.payload);
    },
    setCode(state, action: PayloadAction<string>) {
      state.code = action.payload;
    },
    setHasShownVehiclesDialog(state, action: PayloadAction<boolean>) {
      state.hasShownVehiclesDialog = action.payload;
    },
    clear() {
      return { ...initialState };
    }
  }
});

export const { setPersonalInfo, setLocation, setCode, setHasShownVehiclesDialog, clear } = registrationSlice.actions;


