/**
 * Credit Card Utilities
 *
 * This module provides pure utility functions for credit card operations.
 * These functions are stateless and contain no business logic, making them
 * easy to test and reuse across different parts of the application.
 *
 * @module CreditCardUtils
 * @author Senior Frontend Developer
 * @since 1.0.0
 */

import { CardType, CardBrand } from "../types/credit-card.types";

/**
 * Formatea el número de tarjeta agregando espacios cada 4 dígitos
 * @param value - Número de tarjeta sin formatear
 * @returns Número de tarjeta formateado con espacios
 * 
 * @example
 * ```typescript
 * const formatted = formatCardNumber("4111111111111111");
 * // Returns "4111 1111 1111 1111"
 * ```
 */
export const formatCardNumber = (value: string): string => {
  const numbers = value.replace(/\D/g, "");
  const groups = numbers.match(/.{1,4}/g);
  return groups ? groups.join(" ") : numbers;
};

// Helper: Validar si un mes es válido (1-12)
const isValidMonth = (monthNum: number): boolean => {
  return monthNum >= 1 && monthNum <= 12;
};

// Helper: Formatear un solo dígito
const formatSingleDigit = (digit: string): string => {
  if (digit >= "2" && digit <= "9") {
    return "0" + digit;
  }
  if (digit === "0" || digit === "1") {
    return digit;
  }
  return "";
};

// Helper: Manejar mes inválido
const handleInvalidMonth = (firstDigit: string): string => {
  return firstDigit <= "1" ? firstDigit : "";
};

// Helper: Formatear mes con slash
const formatMonthWithSlash = (month: string, monthNum: number, firstDigit: string): string => {
  if (!isValidMonth(monthNum)) {
    return handleInvalidMonth(firstDigit);
  }
  return month + "/";
};

// Helper: Formatear mes y año
const formatMonthAndYear = (month: string, year: string, monthNum: number, firstDigit: string): string => {
  if (!isValidMonth(monthNum)) {
    return handleInvalidMonth(firstDigit);
  }
  return month + "/" + year;
};

/**
 * Formatea la fecha de expiración agregando "/" automáticamente
 * @param value - Fecha sin formatear
 * @returns Fecha formateada como MM/YY
 * 
 * @example
 * ```typescript
 * const formatted = formatExpiryDate("1225");
 * // Returns "12/25"
 * ```
 */
export const formatExpiryDate = (value: string): string => {
  const numbers = value.replace(/\D/g, "");
  
  if (numbers.length === 0) return "";
  
  if (numbers.length === 1) {
    return formatSingleDigit(numbers[0]);
  }
  
  if (numbers.length === 2) {
    const month = numbers.slice(0, 2);
    const monthNum = parseInt(month);
    return formatMonthWithSlash(month, monthNum, numbers[0]);
  }
  
  if (numbers.length >= 3) {
    const month = numbers.slice(0, 2);
    const year = numbers.slice(2);
    const monthNum = parseInt(month);
    return formatMonthAndYear(month, year, monthNum, numbers[0]);
  }
  
  return numbers;
};

/**
 * Detecta el tipo de tarjeta basado en los primeros dígitos
 * @param cardNumber - Número de tarjeta
 * @returns Tipo de tarjeta detectado
 * 
 * @example
 * ```typescript
 * const cardType = getCardType("4111111111111111");
 * // Returns "visa"
 * ```
 */
export const getCardType = (cardNumber: string): CardType => {
  if (!cardNumber || cardNumber.length < 6) {
    return null;
  }

  const firstDigits = cardNumber.replace(/\s/g, "").substring(0, 6);
  
  if (firstDigits.startsWith("4")) {
    return "visa";
  } else if (
    firstDigits.startsWith("51") ||
    firstDigits.startsWith("52") ||
    firstDigits.startsWith("53") ||
    firstDigits.startsWith("54") ||
    firstDigits.startsWith("55") ||
    (parseInt(firstDigits) >= 2221 && parseInt(firstDigits) <= 2720)
  ) {
    return "mastercard";
  }
  
  return null;
};

/**
 * Obtiene el texto de la marca de tarjeta
 * @param brand - Marca de la tarjeta
 * @returns Texto de la marca
 * 
 * @example
 * ```typescript
 * const brandText = getCardBrandText("visa");
 * // Returns "Visa"
 * ```
 */
export const getCardBrandText = (brand: CardBrand): string => {
  return brand === "visa" ? "Visa" : "Master Card";
};

/**
 * Obtiene el texto del tipo de tarjeta
 * @param type - Tipo de tarjeta
 * @returns Texto del tipo
 * 
 * @example
 * ```typescript
 * const typeText = getCardTypeText("credit");
 * // Returns "T. Crédito"
 * ```
 */
export const getCardTypeText = (type: "credit" | "debit"): string => {
  return type === "credit" ? "T. Crédito" : "T. Débito";
};

/**
 * Obtiene los últimos 4 dígitos de un número de tarjeta
 * @param cardNumber - Número completo de la tarjeta
 * @returns Últimos 4 dígitos
 * 
 * @example
 * ```typescript
 * const lastFour = getLastFourDigits("4111111111111111");
 * // Returns "1111"
 * ```
 */
export const getLastFourDigits = (cardNumber: string): string => {
  const numbers = cardNumber.replace(/\s/g, "");
  return numbers.slice(-4);
};

