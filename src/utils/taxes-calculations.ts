/**
 * Utilidades para cálculos de impuestos vehiculares
 * 
 * Funciones reutilizables para calcular totales y formatear
 * valores relacionados con impuestos vehiculares.
 */

import type { TaxesItem } from "@/types/ai-chat.types";
import { parseCurrencyString } from "./currency";

/**
 * Calcula el total departamental basado en items seleccionados
 * 
 * @param departamentales - Array de impuestos departamentales
 * @returns Total numérico calculado
 */
export const calculateDepartamentalTotal = (departamentales: TaxesItem[]): number => {
  return departamentales
    .filter((item) => item.seleccionado)
    .reduce((sum, item) => sum + parseCurrencyString(item.montoFmt), 0);
};

/**
 * Retorna el total municipal cuando están incluidos
 * 
 * @param totalMunicipal - Total municipal base
 * @returns Total municipal
 */
export const getMunicipalTotalIncluded = (totalMunicipal: number): number => {
  return totalMunicipal;
};

/**
 * Retorna 0 cuando los municipales no están incluidos
 * 
 * @returns 0
 */
export const getMunicipalTotalExcluded = (): number => {
  return 0;
};

/**
 * Calcula el total general sumando departamental y municipal
 * 
 * @param totalDepartamental - Total departamental
 * @param totalMunicipal - Total municipal
 * @returns Total general calculado
 */
export const calculateGeneralTotal = (
  totalDepartamental: number,
  totalMunicipal: number
): number => {
  return totalDepartamental + totalMunicipal;
};

