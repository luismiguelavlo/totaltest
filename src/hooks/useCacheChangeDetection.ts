import { useMemo, useRef, useCallback } from 'react';
import { VehicleData, ValidityData } from '@/types/validity.types';
import { buildValidityCacheKey, getCachedValidity } from '@/utils/validityCache';
import { getCachedVehicles } from '@/utils/entitiesCache';
import { mapUserVehicleToVehicleData } from '@/infraestructure/mappers/vehicles-me.mappers';

/**
 * Helper: Comparar arrays de forma eficiente (sin JSON.stringify)
 */
const arraysEqual = (a: number[] | null, b: number[] | null): boolean => {
  if (a === b) return true;
  if (a === null || b === null) return false;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
};

/**
 * Hook personalizado para detectar cambios en el cache de valididades
 * 
 * Encapsula toda la lógica de:
 * - Generación de hash del estado del cache
 * - Detección de cambios reales comparando con el hash anterior
 * - Retorna un callback que actualiza Redux solo cuando hay cambios reales
 * 
 * @param vehicles - Array de vehículos a monitorear
 * @param isGuestMode - Si está en modo invitado
 * @param isAuthenticated - Si está autenticado
 * @returns Callback para actualizar vehículos cuando hay cambios en el cache
 */
export const useCacheChangeDetection = (
  vehicles: VehicleData[],
  isGuestMode: boolean,
  isAuthenticated: boolean
) => {
  // ✨ Ref para trackear el hash anterior del cache
  const previousCacheHashRef = useRef<string>('');

  // ✨ OPTIMIZACIÓN: Generar hash del estado del cache con useMemo
  // Solo recalcula cuando cambian los vehículos, evitando trabajo innecesario
  const cacheStateHash = useMemo(() => {
    if (vehicles.length === 0 || isGuestMode || !isAuthenticated) {
      return '';
    }
    
    // Generar hash simple del estado del cache para cada vehículo con "Tran. Municipal"
    const hashParts: string[] = [];
    
    vehicles.forEach((vehicle) => {
      const hasTranMunicipal = (vehicle.validities ?? []).some((v: ValidityData) => v.title === "Tran. Municipal");
      if (!hasTranMunicipal) return;
      
      const cacheKey = buildValidityCacheKey({
        plate: vehicle.plate,
        department: vehicle.meta?.department,
        title: 'Tran. Municipal',
      });
      
      if (cacheKey) {
        const cachedEntry = getCachedValidity(cacheKey);
        const hasDebts = cachedEntry?.hasDebts ?? false;
        const debtYears = cachedEntry?.debtYears ?? null;
        // Crear hash simple: cacheKey:hasDebts:debtYears (sin JSON.stringify)
        const debtYearsStr = debtYears ? debtYears.join(',') : 'null';
        hashParts.push(`${cacheKey}:${hasDebts}:${debtYearsStr}`);
      }
    });
    
    const sortedHashParts = hashParts.toSorted((a, b) => a.localeCompare(b));
    return sortedHashParts.join('|');
  }, [vehicles, isGuestMode, isAuthenticated]);

  // ✨ Callback para actualizar vehículos cuando hay cambios en el cache
  const updateVehiclesIfCacheChanged = useCallback((setVehicles: (vehicles: VehicleData[]) => void) => {
    if (cacheStateHash === '' || cacheStateHash === previousCacheHashRef.current) {
      return; // No hay cambios o es el mismo hash
    }
    
    // El hash cambió, verificar si realmente hay cambios significativos
    const cachedUserVehicles = getCachedVehicles();
    if (!cachedUserVehicles || cachedUserVehicles.length === 0) {
      previousCacheHashRef.current = cacheStateHash;
      return;
    }
    
    // Verificar cambios reales comparando con el estado anterior
    let hasRealChanges = false;
    const vehiclesWithTranMunicipal = vehicles.filter((vehicle) => 
      (vehicle.validities ?? []).some((v: ValidityData) => v.title === "Tran. Municipal")
    );
    
    for (const vehicle of vehiclesWithTranMunicipal) {
      const cacheKey = buildValidityCacheKey({
        plate: vehicle.plate,
        department: vehicle.meta?.department,
        title: 'Tran. Municipal',
      });
      
      if (!cacheKey) continue;
      
      const cachedEntry = getCachedValidity(cacheKey);
      const currentHasDebts = cachedEntry?.hasDebts ?? false;
      const currentDebtYears = cachedEntry?.debtYears ?? null;
      
      // Buscar en el hash anterior para comparar
      const previousHashPart = previousCacheHashRef.current
        .split('|')
        .find(part => part.startsWith(`${cacheKey}:`));
      
      if (previousHashPart) {
        // Extraer valores del hash anterior
        const [, prevHasDebtsStr, prevDebtYearsStr] = previousHashPart.split(':');
        const prevHasDebts = prevHasDebtsStr === 'true';
        const prevDebtYears = prevDebtYearsStr === 'null' ? null : prevDebtYearsStr.split(',').map(Number);
        
        // Comparar eficientemente sin JSON.stringify
        if (prevHasDebts !== currentHasDebts || !arraysEqual(prevDebtYears, currentDebtYears)) {
          hasRealChanges = true;
          break; // Ya encontramos un cambio, no necesitamos seguir
        }
      } else if (cachedEntry) {
        // No había estado anterior pero ahora hay cache, es un cambio
        hasRealChanges = true;
        break;
      }
    }
    
    // Actualizar el hash anterior
    previousCacheHashRef.current = cacheStateHash;
    
    // Solo actualizar Redux si hay cambios reales
    if (hasRealChanges) {
      // Re-mapear vehículos desde el cache con los nuevos datos de valididades
      const vehiclesData = cachedUserVehicles.map(mapUserVehicleToVehicleData);
      setVehicles(vehiclesData);
    }
  }, [cacheStateHash, vehicles]);

  return updateVehiclesIfCacheChanged;
};

