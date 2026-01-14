/**
 * Selectores para el slice de properties
 * 
 * Este archivo se separa del slice principal para evitar dependencias circulares.
 * Los selectores necesitan RootState, que se define en store.ts después de importar los slices.
 */

import { createSelector } from "@reduxjs/toolkit";
import {
  ImmovableWithReminders,
  immovableWithRemindersFromDTO,
} from "@/core/entities/immovable.entity";
import type { RootState } from "../store";

// ============================================================================
// Selectores - Convierten DTOs a entidades con Date objects
// ============================================================================

/** Selector base para obtener el estado de properties */
const selectPropertiesState = (state: RootState) => state.properties;

/** Selector base para obtener items (DTOs) */
const selectItemsDTO = (state: RootState) => state.properties.items;

/**
 * Selector que convierte ImmovableWithRemindersDTO[] a ImmovableWithReminders[]
 *
 * Convierte todas las fechas de string ISO a objetos Date.
 *
 * @example
 * ```typescript
 * const immovables = useSelector(selectImmovables);
 * immovables.forEach(imm => {
 *   console.log(imm.createdAt instanceof Date); // true
 *   imm.reminders.forEach(rem => {
 *     console.log(rem.dueDate instanceof Date || rem.dueDate === null); // true
 *   });
 * });
 * ```
 */
export const selectImmovables = createSelector(
  [selectItemsDTO],
  (items): ImmovableWithReminders[] =>
    items.map((dto) => immovableWithRemindersFromDTO(dto))
);

