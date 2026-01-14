import { SPANISH_MONTHS } from "./constants";
import { parseDateString } from "@/utils/validities";

/**
 * Utilidades para formateo de fechas en el calendario de vigencias
 */

/**
 * Formatea una fecha YYYY-MM-DD a "Mes del Año" en español
 */
export const formatMonthYear = (dateStr: string): string => {
  if (!dateStr) return '';
  const [year, month] = dateStr.split('-').map(Number);
  if (isNaN(year) || isNaN(month) || month < 1 || month > 12) return '';
  return `${SPANISH_MONTHS[month - 1]} del ${year}`;
};

/**
 * Extrae el día de una fecha YYYY-MM-DD
 */
export const getDayFromDate = (dateStr: string): string => {
  if (!dateStr) return '';
  const [, , day] = dateStr.split('-');
  return day ?? '';
};

/**
 * Compara si dos fechas están en el mismo mes y año
 */
export const isSameMonthAndYear = (
  dateStr: string | null | undefined,
  referenceDate: Date | null
): boolean => {
  if (!referenceDate || !dateStr) return false;
  
  const d = parseDateString(dateStr);
  if (!d) return false;
  
  return (
    d.getFullYear() === referenceDate.getFullYear() &&
    d.getMonth() === referenceDate.getMonth()
  );
};

