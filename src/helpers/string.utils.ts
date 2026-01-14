/**
 * Utilidades para manipulación de strings
 * 
 * @module StringUtils
 * @since 1.0.0
 */

/**
 * Capitaliza la primera letra de un texto y convierte el resto a minúsculas
 * 
 * @param text - Texto a capitalizar
 * @returns Texto con la primera letra en mayúscula
 * 
 * @example
 * ```typescript
 * capitalizeFirstLetter("HELLO WORLD"); // "Hello world"
 * capitalizeFirstLetter("john"); // "John"
 * ```
 */
export const capitalizeFirstLetter = (text: string): string => {
  if (!text) return '';
  return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
};

