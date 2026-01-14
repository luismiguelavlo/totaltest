import { useMemo, useCallback } from 'react';
import { VehicleData, ValidityData } from '@/types/validity.types';
import { buildValidityCacheKey, getCachedValidity } from '@/utils/validityCache';
import { computeDays, shouldShowWarning } from '@/utils/validities';

/**
 * Hook personalizado para procesar vehículos y sus valididades
 * 
 * Encapsula toda la lógica de:
 * - Corrección de valididades "Tran. Municipal" usando el cache
 * - Cálculo de días restantes y estados
 * - Determinación de advertencias
 * 
 * @param vehicles - Array de vehículos a procesar
 * @param cacheVersion - Versión del cache (se incrementa cuando se actualiza) para forzar re-evaluación
 * @returns Array de vehículos con valididades procesadas
 */
export const useProcessedVehicles = (vehicles: VehicleData[] | undefined, cacheVersion: number = 0) => {
  // Helper: Corregir validity de "Tran. Municipal" usando el cache si es necesario
  const correctTranMunicipalValidity = useCallback((
    validity: ValidityData,
    vehiclePlate: string,
    vehicleDepartment?: string
  ): ValidityData => {
    if (validity.title !== 'Tran. Municipal') {
      return validity;
    }

    const cacheKey = buildValidityCacheKey({
      plate: vehiclePlate,
      department: vehicleDepartment,
      title: 'Tran. Municipal',
    });
    
    // ✨ Leer cache y request pendiente
    const cachedEntry = cacheKey ? getCachedValidity(cacheKey) : null;
    
    // Si hay cache con deudas pero la validity dice "Paz y Salvo", corregirla
    if (cachedEntry && cachedEntry.hasDebts && cachedEntry.debtYears && cachedEntry.debtYears.length > 0) {
      const debtYearsString = cachedEntry.debtYears.join(', ');
      // Solo corregir si la validity actual es incorrecta
      if (validity.date === 'Paz y Salvo' || validity.status === 'active') {
        return {
          ...validity,
          date: debtYearsString,
          status: 'expired' as const,
        };
      }
    }
    
    return validity;
  }, []);

  // Helper: Calcular status final para validez de vehículo
  const calculateVehicleValidityStatus = useCallback((
    validity: ValidityData,
    computedStatus: string,
    daysLeft: number | null,
    shouldWarn: boolean
  ): 'active' | 'expired' | 'no-date' | 'pending' | 'warning' => {
    // ✨ Para "Tran. Municipal", respetar el status que ya viene de mapDebtsToValidities
    // Esto es necesario porque las fechas "Paz y Salvo" o "2025, 2024" no se pueden parsear
    // y computeDays retorna 'no-date', pero el status correcto ya está en validity.status
    const isTranMunicipal = validity.title === 'Tran. Municipal';
    const isPazYSalvoOrYears = validity.date === 'Paz y Salvo' || 
                               (validity.date && /^\d{4}(,\s*\d{4})*$/.test(validity.date.trim()));
    
    if (isTranMunicipal && isPazYSalvoOrYears) {
      // Respetar el status que ya viene de mapDebtsToValidities
      return validity.status;
    }
    
    if (computedStatus === 'no-date' || computedStatus === 'expired') {
      return computedStatus;
    }
    if (shouldWarn) {
      return 'warning';
    }
    return validity.status;
  }, []);

  // ✨ OPTIMIZACIÓN: Pre-procesar todas las valididades de vehículos una vez con useMemo
  // Esto evita recalcular en cada render y mejora significativamente el rendimiento
  const processedVehicles = useMemo(() => {
    if (!vehicles || vehicles.length === 0) {
      return [];
    }
    
    const result = vehicles.map((vehicle) => {
      // Procesar todas las valididades del vehículo una vez
      const processedValidities = vehicle.validities.map((validity: ValidityData) => {
        // Corregir "Tran. Municipal" usando el cache si es necesario
        const correctedValidity = correctTranMunicipalValidity(
          validity,
          vehicle.plate,
          vehicle.meta?.department
        );
        
        // Calcular días restantes y status
        const { status: computedStatus, daysLeft } = computeDays(correctedValidity.date);
        const shouldWarn = shouldShowWarning('vehicle', correctedValidity.title, daysLeft);
        const finalStatus = calculateVehicleValidityStatus(
          correctedValidity,
          computedStatus,
          daysLeft,
          shouldWarn
        );
        
        // Retornar validez procesada con todos los datos calculados
        return {
          ...correctedValidity,
          status: finalStatus,
          computedStatus,
          daysLeft,
          shouldWarn,
        };
      });
      
      // Retornar vehículo con valididades procesadas
      return {
        ...vehicle,
        validities: processedValidities,
      };
    });
    
    return result;
  }, [vehicles, correctTranMunicipalValidity, calculateVehicleValidityStatus, cacheVersion]);

  return processedVehicles;
};

