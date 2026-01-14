"use client";

import { useState, useCallback } from "react";

// ============================================================================
// TYPES
// ============================================================================

interface UsePlateInputReturn {
  plateInput: string;
  setPlateInput: React.Dispatch<React.SetStateAction<string>>;
  handlePlateInputChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  isValidPlateFormat: (plate: string) => boolean;
  filterPlateInput: (value: string) => string;
  normalizedPlate: string;
  clearPlateInput: () => void;
}

// ============================================================================
// CONSTANTS
// ============================================================================

/** Máximo de caracteres permitidos en una placa */
const MAX_PLATE_LENGTH = 6;

/** Patrón regex para validar formato de placa colombiana */
const PLATE_PATTERN = /^([A-Z]{2,3}\d{3,4}|[A-Z]{3}\d{2}[A-Z])$/;

// ============================================================================
// HOOK
// ============================================================================

/**
 * Hook para manejar el input de placa vehicular.
 * Incluye validación de formato y filtrado de caracteres.
 */
export const usePlateInput = (): UsePlateInputReturn => {
  const [plateInput, setPlateInput] = useState("");

  /**
   * Filtra caracteres no permitidos en el input de placa.
   * Solo permite letras y números, convierte a mayúsculas.
   */
  const filterPlateInput = useCallback((value: string): string => {
    const filtered = value.toUpperCase().replace(/[^A-Z0-9]/g, "");
    return filtered.slice(0, MAX_PLATE_LENGTH);
  }, []);

  /**
   * Valida el formato de placa colombiana.
   * Formatos permitidos:
   * - ABC123 (3 letras + 3 números)
   * - ABC12D (3 letras + 2 números + 1 letra)
   * - AB123 (2 letras + 3 números)
   * - CD0123 (2 letras + 4 números)
   * - EJ245 (2 letras + 3 números)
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
   * Handler para cambios en el input de placa.
   * Filtra automáticamente caracteres no permitidos.
   */
  const handlePlateInputChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const filteredValue = filterPlateInput(event.target.value);
      setPlateInput(filteredValue);
    },
    [filterPlateInput]
  );

  /**
   * Limpia el input de placa.
   */
  const clearPlateInput = useCallback(() => {
    setPlateInput("");
  }, []);

  /**
   * Placa normalizada (trimmed y uppercase).
   */
  const normalizedPlate = plateInput.trim().toUpperCase();

  return {
    plateInput,
    setPlateInput,
    handlePlateInputChange,
    isValidPlateFormat,
    filterPlateInput,
    normalizedPlate,
    clearPlateInput,
  };
};

