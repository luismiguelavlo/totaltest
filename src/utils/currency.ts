/**
 * Utilidades para formateo y parsing de moneda
 * 
 * Funciones reutilizables para trabajar con valores monetarios
 * en el formato colombiano (COP).
 */

/**
 * Formatea un número como moneda colombiana (COP)
 * 
 * @param amount - Cantidad numérica a formatear
 * @returns String formateado como moneda (ej: "$ 480.000")
 * 
 * @example
 * ```typescript
 * formatCurrency(480000); // "$ 480.000"
 * formatCurrency(1234567); // "$ 1.234.567"
 * ```
 */
export const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
};

/**
 * Parsea un string de moneda a número
 * 
 * Elimina todos los caracteres no numéricos y convierte a número.
 * 
 * @param value - String con formato de moneda (ej: "$ 480.000")
 * @returns Número parseado (ej: 480000)
 * 
 * @example
 * ```typescript
 * parseCurrencyString("$ 480.000"); // 480000
 * parseCurrencyString("$ 1.234.567"); // 1234567
 * ```
 */
export const parseCurrencyString = (value: string): number => {
  const cleaned = value.replace(/\D/g, "");
  const parsed = parseFloat(cleaned);
  return isNaN(parsed) ? 0 : parsed;
};

