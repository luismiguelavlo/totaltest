import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { ImmovableWithRemindersDTO, ReminderDTO } from '@/core/entities/immovable.entity';

/**
 * Estado de Redux para properties (inmuebles)
 *
 * IMPORTANTE: Este estado almacena DTOs (plain objects) en lugar de entidades con Date.
 * Esto garantiza que el estado sea serializable y compatible con Redux DevTools.
 *
 * Para obtener entidades con objetos Date, usa los selectores:
 * - selectImmovables: convierte ImmovableWithRemindersDTO[] a ImmovableWithReminders[]
 * - selectImmovableById: convierte un DTO específico a entidad
 *
 * @see ImmovableWithRemindersDTO
 * @see ReminderDTO
 */
interface PropertiesState {
  /** DTOs serializables - usar selectImmovables para obtener entidades con Date */
  items: ImmovableWithRemindersDTO[];
  propertyIcons: Record<string, string>; // { [immovableId]: iconPath }
}

const initialState: PropertiesState = {
  items: [],
  propertyIcons: {},
};

export const propertiesSlice = createSlice({
  name: 'properties',
  initialState,
  reducers: {
    /** Almacena DTOs serializables. Usa selectImmovables para obtener entidades con Date */
    setImmovables: (state, action: PayloadAction<ImmovableWithRemindersDTO[]>) => {
      state.items = action.payload;
    },
    /** Almacena DTO serializable. Usa selectImmovables para obtener entidades con Date */
    addImmovable: (state, action: PayloadAction<ImmovableWithRemindersDTO>) => {
      state.items = [action.payload, ...state.items];
    },
    /** Almacena DTO serializable. Usa selectImmovables para obtener entidades con Date */
    updateImmovable: (state, action: PayloadAction<ImmovableWithRemindersDTO>) => {
      state.items = state.items.map((p) => (p.id === action.payload.id ? action.payload : p));
    },
    removeImmovable: (state, action: PayloadAction<string>) => {
      state.items = state.items.filter((p) => p.id !== action.payload);
    },
    clearImmovables: (state) => {
      state.items = [];
    },
    /** dueDate ahora es string | null (ISO format) para serialización */
    updateReminderDueDate: (
      state,
      action: PayloadAction<{ immovableId: string; reminderId: string; dueDate: string | null }>
    ) => {
      const { immovableId, reminderId, dueDate } = action.payload;
      const immovable = state.items.find((p) => p.id === immovableId);
      if (!immovable) return;
      immovable.reminders = immovable.reminders.map((rem: ReminderDTO) =>
        rem.id === reminderId ? { ...rem, dueDate } : rem
      );
    },
    // Mantener acciones legacy para compatibilidad (si se usan en algún lugar)
    addProperty: (state, action: PayloadAction<any>) => {
      // Esta acción se mantiene por compatibilidad pero no se usa directamente
      // Los componentes deben usar addImmovable
    },
    updateProperty: (state, action: PayloadAction<any>) => {
      // Esta acción se mantiene por compatibilidad pero no se usa directamente
      // Los componentes deben usar updateImmovable
    },
    removeProperty: (state, action: PayloadAction<string>) => {
      state.items = state.items.filter((p) => p.id !== action.payload);
    },
    /** date se almacena directamente como string (ya no se convierte a Date) */
    updatePropertyValidityDate: (
      state,
      action: PayloadAction<{ propertyId: string; validityId: string; date: string; manual?: boolean }>
    ) => {
      const { propertyId, validityId, date } = action.payload;
      const immovable = state.items.find((p) => p.id === propertyId);
      if (!immovable) return;
      const reminder = immovable.reminders.find((r: ReminderDTO) => r.id === validityId);
      if (reminder) {
        // Almacenar como string ISO, no como Date
        reminder.dueDate = date ?? null;
      }
    },
    setPropertyIcon: (state, action: PayloadAction<{ immovableId: string; iconPath: string }>) => {
      state.propertyIcons[action.payload.immovableId] = action.payload.iconPath;
    },
    removePropertyIcon: (state, action: PayloadAction<string>) => {
      delete state.propertyIcons[action.payload];
    },
  },
});

export const {
  setImmovables,
  addImmovable,
  updateImmovable,
  removeImmovable,
  clearImmovables,
  updateReminderDueDate,
  addProperty,
  updateProperty,
  removeProperty,
  updatePropertyValidityDate,
  setPropertyIcon,
  removePropertyIcon,
} = propertiesSlice.actions;
export default propertiesSlice.reducer;
