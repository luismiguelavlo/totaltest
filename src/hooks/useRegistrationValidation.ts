'use client';

import { useCallback, useMemo } from 'react';
import { useValidation } from '@/app/(auth)/_components/validation-context/ValidationContext';
import type { RegistrationMode } from '@/types/registration.types';

/**
 * Hook para manejar la validación de pasos en el proceso de registro
 *
 * Este hook centraliza la lógica de validación de pasos, eliminando
 * la necesidad de mantener un estado duplicado de validación.
 *
 * Características:
 * - Usa directamente el ValidationContext para obtener el estado de validación
 * - Soporta modos 'normal' y 'social' con diferentes pasos
 * - Proporciona funciones para verificar si un paso específico es válido
 * - Elimina la necesidad de sincronizar estado local con el contexto
 *
 * @param mode - Modo de registro ('normal' o 'social')
 * @returns Objeto con funciones para verificar validación de pasos
 */
export const useRegistrationValidation = (mode: RegistrationMode = 'normal') => {
  const { getStepValid, version } = useValidation();

  /**
   * Verifica si un paso específico es válido según su key
   *
   * @param stepKey - Key del paso a verificar ('personalInfo', 'location', 'codeVerification')
   * @returns true si el paso es válido, false en caso contrario
   */
  const isStepValid = useCallback(
    (stepKey: 'personalInfo' | 'location' | 'codeVerification'): boolean => {
      return getStepValid(stepKey);
    },
    [getStepValid]
  );

  /**
   * Determina si el paso actual es válido según su índice
   *
   * En modo 'normal': personalInfo (0), location (1), codeVerification (2)
   * En modo 'social': personalInfo (0), location (1)
   *
   * @param stepIndex - Índice del paso actual (0, 1, 2)
   * @returns true si el paso actual es válido, false en caso contrario
   */
  const getCurrentStepValidation = useCallback(
    (stepIndex: number): boolean => {
      if (mode === 'social') {
        // En modo social: personalInfo (0) y location (1)
        switch (stepIndex) {
          case 0:
            return getStepValid('personalInfo');
          case 1:
            return getStepValid('location');
          default:
            return false;
        }
      } else {
        // En modo normal: personalInfo (0), location (1), codeVerification (2)
        switch (stepIndex) {
          case 0:
            return getStepValid('personalInfo');
          case 1:
            return getStepValid('location');
          case 2:
            return getStepValid('codeVerification');
          default:
            return false;
        }
      }
    },
    [mode, getStepValid]
  );

  /**
   * Obtiene el estado completo de validación
   *
   * Útil para debugging o cuando se necesita el estado completo.
   * Nota: Este método devuelve un objeto nuevo en cada llamada,
   * por lo que no debe usarse para comparaciones directas.
   *
   * @returns Objeto con el estado de validación de todos los pasos
   */
  const getValidationState = useCallback(() => {
    return {
      personalInfo: getStepValid('personalInfo'),
      location: getStepValid('location'),
      credentials: getStepValid('credentials'),
      codeVerification: getStepValid('codeVerification'),
    };
  }, [getStepValid]);

  /**
   * Versión del contexto de validación
   *
   * Útil para detectar cambios en el estado de validación
   * sin necesidad de re-renderizar el componente.
   */
  const validationVersion = useMemo(() => version, [version]);

  return {
    isStepValid,
    getCurrentStepValidation,
    getValidationState,
    validationVersion,
  };
};

