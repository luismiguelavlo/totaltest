/**
 * Credit Card Validation Schema
 *
 * This module provides centralized validation schemas for credit card data
 * using Zod. It ensures consistent validation across all credit card forms
 * and eliminates code duplication.
 *
 * @module CreditCardSchema
 * @author Senior Frontend Developer
 * @since 1.0.0
 */

import { z } from "zod";

/**
 * Credit card form validation schema
 *
 * This schema validates all credit card form fields including:
 * - Card number (16-19 digits, numeric only)
 * - First name (2-50 characters, letters and spaces only)
 * - Last name (2-50 characters, letters and spaces only)
 * - Expiry date (MM/YY format, not expired)
 * - CVV (3 digits, numeric only)
 *
 * @example
 * ```typescript
 * import { creditCardSchema } from "@/schemas/credit-card.schema";
 *
 * // Validate form data
 * const result = creditCardSchema.safeParse(formData);
 * if (result.success) {
 *   // Data is valid
 *   console.log(result.data);
 * } else {
 *   // Handle validation errors
 *   console.log(result.error.errors);
 * }
 * ```
 */
export const creditCardSchema = z.object({
  /**
   * Credit card number validation
   * - Must be 16-19 digits
   * - Only numeric characters and spaces allowed
   * - Spaces are automatically handled by formatters
   */
  cardNumber: z
    .string()
    .min(16, "El número de tarjeta debe tener 16 dígitos")
    .max(19, "El número de tarjeta es muy largo")
    .regex(/^[\d\s]+$/, "Solo se permiten caracteres numéricos"),

  /**
   * First name validation
   * - Must be 2-50 characters
   * - Only letters and spaces allowed
   * - Supports Spanish characters (áéíóúñ)
   */
  firstName: z
    .string()
    .min(2, "El nombre debe tener al menos 2 caracteres")
    .max(50, "El nombre no puede exceder 50 caracteres")
    .regex(/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/, "El nombre solo puede contener letras y espacios"),

  /**
   * Last name validation
   * - Must be 2-50 characters
   * - Only letters and spaces allowed
   * - Supports Spanish characters (áéíóúñ)
   */
  lastName: z
    .string()
    .min(2, "Los apellidos deben tener al menos 2 caracteres")
    .max(50, "Los apellidos no pueden exceder 50 caracteres")
    .regex(/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/, "Los apellidos solo pueden contener letras y espacios"),

  /**
   * Expiry date validation
   * - Must be in MM/YY format
   * - Month must be between 01-12
   * - Year must not be in the past
   * - If current year, month must not be in the past
   */
  expiryDate: z
    .string()
    .refine((value) => {
      const [month, year] = value.split("/");
      
      // Check if month and year exist
      if (!month || !year) return false;
      
      const monthNum = parseInt(month);
      
      // Validate month range
      if (monthNum < 1 || monthNum > 12) return false;
      
      // Check if card is not expired
      const currentDate = new Date();
      const currentYear = currentDate.getFullYear() % 100;
      const currentMonth = currentDate.getMonth() + 1;
      
      const cardMonth = parseInt(month);
      const cardYear = parseInt(year);
      
      // Card is expired if year is in the past
      if (cardYear < currentYear) return false;
      
      // If same year, month must not be in the past
      if (cardYear === currentYear && cardMonth < currentMonth) return false;
      
      return true;
    }, "Fecha inválida o tarjeta vencida"),

  /**
   * CVV validation
   * - Must be exactly 3 digits
   * - Only numeric characters allowed
   */
  cvv: z
    .string()
    .min(3, "El CVV debe tener 3 dígitos")
    .max(3, "El CVV debe tener 3 dígitos")
    .regex(/^\d+$/, "El CVV solo puede contener números"),
});

/**
 * TypeScript type inferred from the credit card schema
 *
 * This type represents the validated form data structure
 * and can be used throughout the application for type safety.
 *
 * @example
 * ```typescript
 * import { CreditCardFormData } from "@/schemas/credit-card.schema";
 *
 * const handleSubmit = (data: CreditCardFormData) => {
 *   // data is fully typed and validated
 *   console.log(data.cardNumber); // string
 *   console.log(data.firstName);  // string
 *   // ...
 * };
 * ```
 */
export type CreditCardFormData = z.infer<typeof creditCardSchema>;

