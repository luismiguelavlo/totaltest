/**
 * Entity Validation Schemas
 *
 * Schemas de validación Zod para vehículos y propiedades.
 *
 * @module EntitySchema
 * @since 1.0.0
 */

import { z } from 'zod';

/**
 * Schema de validación para vehículos
 *
 * Valida placas colombianas en los siguientes formatos:
 * - AAA000 - Automóviles particulares
 * - AAA00A - Motocicletas
 * - AA000 - Vehículos oficiales antiguos
 * - AA0000 - Vehículos diplomáticos
 * - EJ000/PN000 - Militares
 */
export const vehicleSchema = z.object({
  plate: z
    .string()
    .min(5, 'La placa debe tener entre 5 y 6 caracteres')
    .max(6, 'La placa debe tener máximo 6 caracteres')
    .transform((v) => v.toUpperCase())
    .refine(
      (v) => {
        const patterns = [
          /^[A-Z]{3}\d{3}$/, // Automóviles: ABC123
          /^[A-Z]{3}\d{2}[A-Z]$/, // Motocicletas: ABC12D
          /^[A-Z]{2}\d{3}$/, // Oficiales antiguos: AB123
          /^[A-Z]{2}\d{4}$/, // Diplomáticos: CD0123
          /^(EJ|PN)\d{3}$/, // Militares: EJ245, PN123
        ];
        return patterns.some((pattern) => pattern.test(v));
      },
      { message: 'Formato de placa inválido. Ejemplos: ABC123, ABC12D, AB123, CD0123, EJ245' }
    ),
  municipality: z
    .string()
    .min(1, 'Selecciona un municipio')
    .refine(
      (v) => ['Bucaramanga', 'Girón', 'Floridablanca', 'Barrancabermeja'].includes(v),
      { message: 'Selecciona un municipio válido' }
    ),
  department: z.string().optional(),
  docType: z.string().optional(),
  docNumber: z.string().optional(),
});

/**
 * Schema de validación para propiedades/inmuebles
 */
export const propertySchema = z.object({
  nickname: z.string().min(2, 'Ingresa el apodo de la propiedad'),
  department: z
    .union([z.string(), z.number()])
    .refine(
      (v) => {
        if (typeof v === 'string') return v.length > 0;
        return typeof v === 'number' && v > 0;
      },
      { message: 'Selecciona un departamento' }
    ),
  city: z
    .union([z.string(), z.number()])
    .refine(
      (v) => {
        if (typeof v === 'string') return v.length > 0;
        return typeof v === 'number' && v > 0;
      },
      { message: 'Selecciona un municipio' }
    ),
  address: z
    .string()
    .min(5, 'Ingresa una dirección válida')
    .refine((v) => /^[\p{L}\d#\-.,/ºª\s]+$/u.test(v), {
      message: 'Solo letras, números y # - . , /',
    }),
});

/**
 * Tipo inferido del schema de vehículo
 */
export type VehicleFormData = z.infer<typeof vehicleSchema>;

/**
 * Tipo inferido del schema de propiedad
 */
export type PropertyFormData = z.infer<typeof propertySchema>;

