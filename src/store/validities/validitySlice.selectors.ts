/**
 * Selectores para el slice de validities
 * 
 * Este archivo se separa del slice principal para evitar dependencias circulares.
 * Los selectores necesitan RootState, que se define en store.ts después de importar los slices.
 */

import { createSelector } from "@reduxjs/toolkit";
import {
  MunicipalInformation,
  Validity,
} from "../../core/entities/validity.entity";
import type { RootState } from "../store";

// ============================================================================
// Selectores - Convierten DTOs a entidades con métodos
// ============================================================================

/** Selector base para obtener el estado de validity */
const selectValidityState = (state: RootState) => state.validity;

/** Selector base para obtener validities (DTOs) */
const selectValiditiesDTO = (state: RootState) => state.validity.validities;

/** Selector base para obtener validitiesMunicipalities (DTOs) */
const selectValiditiesMunicipalitiesDTO = (state: RootState) =>
  state.validity.validitiesMunicipalities;

/**
 * Selector que convierte ValidityDTO a instancia de Validity con métodos
 *
 * @example
 * ```typescript
 * const validity = useSelector(selectValidityEntities);
 * const total = validity.calculateTotalAmount();
 * const overdue = validity.getOverdueTaxes();
 * ```
 */
export const selectValidityEntities = createSelector(
  [selectValiditiesDTO],
  (validities): Validity => Validity.fromDTO(validities)
);


/**
 * Selector que convierte MunicipalInformationDTO[][] a MunicipalInformation[][]
 *
 * @example
 * ```typescript
 * const municipalities = useSelector(selectValiditiesMunicipalities);
 * municipalities.forEach(group => {
 *   group.forEach(info => console.log(info.calculateTotal()));
 * });
 * ```
 */
export const selectValiditiesMunicipalities = createSelector(
  [selectValiditiesMunicipalitiesDTO],
  (validitiesMunicipalities): MunicipalInformation[][] =>
    validitiesMunicipalities.map((group) =>
      group.map((dto) => MunicipalInformation.fromDTO(dto))
    )
);

/**
 * Selector para obtener el total de validities (no requiere conversión)
 */
export const selectTotalValidities = createSelector(
  [selectValidityState],
  (state) => state.totalValidities
);

/**
 * Selector para obtener el resumen de pago (no requiere conversión)
 */
export const selectPaymentSumary = createSelector(
  [selectValidityState],
  (state) => state.paymentSumary
);

