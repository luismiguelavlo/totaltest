/**
 * Hook para validación de placas vehiculares
 * 
 * Proporciona funciones puras para validar y filtrar placas colombianas.
 * Este hook no maneja estado, solo proporciona funciones de validación.
 * 
 * @module hooks/usePlateValidation
 */

import { useCallback } from 'react';

/**
 * Máximo de caracteres permitidos en una placa
 */
const MAX_PLATE_LENGTH = 6;

/**
 * Patrón regex para validar formato de placa colombiana
 * Formatos permitidos:
 * - ABC123 (3 letras + 3 números)
 * - ABC12D (3 letras + 2 números + 1 letra)
 * - AB123 (2 letras + 3 números)
 * - CD0123 (2 letras + 4 números)
 * - EJ245 (2 letras + 3 números)
 */
const PLATE_PATTERN = /^([A-Z]{2,3}\d{3,4}|[A-Z]{3}\d{2}[A-Z])$/;

/**
 * Retorno del hook usePlateValidation
 */
export interface UsePlateValidationReturn {
  /** Valida si una placa tiene el formato correcto */
  isValidPlateFormat: (plate: string) => boolean;
  /** Filtra caracteres no permitidos en el input de placa */
  filterPlateInput: (value: string) => string;
  /** Normaliza una placa (trim + uppercase) */
  normalizePlate: (plate: string) => string;
}

/**
 * Hook para validación de placas vehiculares
 * 
 * Proporciona funciones puras para validar y filtrar placas colombianas.
 * No maneja estado, solo proporciona funciones de validación reutilizables.
 * 
 * @returns Objeto con funciones de validación y filtrado
 * 
 * @example
 * ```typescript
 * const { isValidPlateFormat, filterPlateInput, normalizePlate } = usePlateValidation();
 * 
 * const isValid = isValidPlateFormat("ABC123"); // true
 * const filtered = filterPlateInput("abc-123"); // "ABC123"
 * const normalized = normalizePlate("  abc123  "); // "ABC123"
 * ```
 */
export const usePlateValidation = (): UsePlateValidationReturn => {
  /**
   * Filtra caracteres no permitidos en el input de placa.
   * Solo permite letras y números, convierte a mayúsculas.
   */
  const filterPlateInput = useCallback((value: string): string => {
    const filtered = value.toUpperCase().replace(/[^A-Z0-9]/g, '');
    return filtered.slice(0, MAX_PLATE_LENGTH);
  }, []);

  /**
   * Valida el formato de placa colombiana.
   * 
   * @param plate - Placa a validar
   * @returns true si la placa tiene un formato válido
   */
  const isValidPlateFormat = useCallback((plate: string): boolean => {
    const normalized = plate.trim().toUpperCase();

    // Solo permitir letras y números
    if (!/^[A-Z0-9]+$/.test(normalized)) {
      return false;
    }

    return PLATE_PATTERN.test(normalized);
  }, []);

  /**
   * Normaliza una placa (trim + uppercase).
   * 
   * @param plate - Placa a normalizar
   * @returns Placa normalizada
   */
  const normalizePlate = useCallback((plate: string): string => {
    return plate.trim().toUpperCase();
  }, []);

  return {
    isValidPlateFormat,
    filterPlateInput,
    normalizePlate,
  };
};

