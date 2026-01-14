import { configureStore, ThunkAction, Action } from '@reduxjs/toolkit';
import { persistStore, persistReducer } from 'redux-persist';
import storage from 'redux-persist/lib/storage';
import { validitySlice } from './validities/validitySlice';
import creditCardReducer from './creditCards/creditCardSlice';
import cartSummaryReducer from './cart/cartSlice';
import vehiclesReducer from './vehicles/vehiclesSlice';
import propertiesReducer from './properties/propertiesSlice';
import pqrReducer from './pqrs/pqrSlice';
import { registrationSlice } from './registration/registrationSlice';
import authReducer from './slices/auth.slice';

// Configuración de persistencia para creditCards
const creditCardPersistConfig = {
  key: 'creditCards',
  storage,
  whitelist: ['cards'], // Solo persistir las tarjetas, no loading ni error
};

// Configuración de persistencia para properties (solo propertyIcons)
const propertiesPersistConfig = {
  key: 'properties',
  storage,
  whitelist: ['propertyIcons'], // Solo persistir los iconos
};

// Reducer persistido para creditCards
const persistedCreditCardReducer = persistReducer(creditCardPersistConfig, creditCardReducer);

// Reducer persistido para properties
const persistedPropertiesReducer = persistReducer(propertiesPersistConfig, propertiesReducer);

export const store = configureStore({
  reducer: {
    validity: validitySlice.reducer,
    creditCards: persistedCreditCardReducer,
    cartSummary: cartSummaryReducer,
    vehicles: vehiclesReducer,
    properties: persistedPropertiesReducer,
    pqrs: pqrReducer,
    registration: registrationSlice.reducer,
    auth: authReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        // Solo ignorar acciones de redux-persist
        // Las excepciones para validity y properties ya no son necesarias
        // porque ahora almacenamos DTOs serializables (plain objects con strings)
        ignoredActions: [
          'persist/PERSIST',
          'persist/REHYDRATE',
          'persist/PURGE',
          'persist/PAUSE',
          'persist/RESUME',
          'persist/REGISTER',
          'persist/FLUSH',
        ],
      },
    }),
});

// Crear el persistor
export const persistor = persistStore(store);

// Definir el tipo de estado de la tienda
export type RootState = ReturnType<typeof store.getState>;

// Definir el tipo de AppDispatch
export type AppDispatch = typeof store.dispatch;

// Definir el tipo de Thunk
export type AppThunk<ReturnType = void> = ThunkAction<ReturnType, RootState, unknown, Action<string>>;
