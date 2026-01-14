/**
 * Personal Information Schema
 * 
 * This schema handles validation for personal information forms,
 * supporting both normal mode and social mode with dynamic validation.
 * 
 * @module Schemas
 * @author Senior Frontend Developer
 * @since 1.0.0
 */

import { z } from "zod";
import { validateDocumentNumber, getDocumentErrorMessage, validateName, validatePhoneNumber } from "@/helpers/validation-helpers";

/**
 * Creates a dynamic personal info schema based on the mode (social or normal)
 * @param isSocial - Whether the form is in social mode
 * @returns Zod schema for validation
 */
export const createPersonalInfoSchema = (isSocial: boolean) => {
  return z.object({
    firstName: z.string().optional(),
    lastName: z.string().optional(),
    documentType: z.string().optional(),
    documentNumber: z.string().optional(),
    phoneNumber: z.string().optional(),
    acceptTerms: z.boolean().optional(),
  }).superRefine((data, ctx) => {
    // Only validate name fields if NOT in social mode
    if (!isSocial) {
      // Validate firstName
      const firstNameValidation = validateName(data.firstName ?? "", "firstName");
      if (!firstNameValidation.isValid) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: firstNameValidation.errorMessage,
          path: ["firstName"],
        });
      }

      // Validate lastName
      const lastNameValidation = validateName(data.lastName ?? "", "lastName");
      if (!lastNameValidation.isValid) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: lastNameValidation.errorMessage,
          path: ["lastName"],
        });
      }
    }

    // Always validate documentType
    if (!data.documentType || data.documentType.trim() === "") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Debes seleccionar un tipo de documento",
        path: ["documentType"],
      });
    }

    // Always validate documentNumber
    if (!data.documentNumber || data.documentNumber.trim() === "") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "El número de documento es requerido",
        path: ["documentNumber"],
      });
    } else if (data.documentType) {
      const isValid = validateDocumentNumber(data.documentType, data.documentNumber);
      if (!isValid) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: getDocumentErrorMessage(data.documentType),
          path: ["documentNumber"],
        });
      }
    }

    // Always validate phoneNumber using helper function
    const phoneValidation = validatePhoneNumber(data.phoneNumber ?? "");
    if (!phoneValidation.isValid) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: phoneValidation.errorMessage,
        path: ["phoneNumber"],
      });
    }

    // Always validate acceptTerms
    if (!data.acceptTerms) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Debes aceptar los términos y condiciones",
        path: ["acceptTerms"],
      });
    }
  });
};

// Export type for form data
export type PersonalInfoFormData = z.infer<ReturnType<typeof createPersonalInfoSchema>>;
