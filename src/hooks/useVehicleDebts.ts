"use client";

import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import {
  buildValidityCacheKey,
  getCachedValidity,
  setCachedValidity,
  getPendingRequest,
  ValidityCacheEntry,
} from "@/utils/validityCache";
import { getDepartamentalInformation } from "@/helpers/departamental-information";
import { getEphemeralDebtKey } from "@/helpers/vehiclePayments.utils";
import { searchTransitDebtAction } from "@/actions/transit/search-transit-debt.action";
import { mapTransitDebtToMunicipalInformation } from '@/utils/transit-debt.mapper';

// ============================================================================
// TYPES
// ============================================================================

interface VehicleForDebt {
  id: string;
  plate: string;
  meta?: {
    department?: string;
    city?: string;
  };
  validities?: Array<{ title: string }>;
}

interface UseVehicleDebtsOptions {
  vehicles: VehicleForDebt[];
  ephemeralVehicles: VehicleForDebt[];
}

interface UseVehicleDebtsReturn {
  loadingValidities: boolean;
  loadingVehicles: Set<string>;
  ephemeralDebts: Map<string, ValidityCacheEntry>;
  setEphemeralDebts: React.Dispatch<React.SetStateAction<Map<string, ValidityCacheEntry>>>;
}

// ============================================================================
// HOOK
// ============================================================================

/**
 * Hook para manejar la carga de deudas de vehículos.
 * Carga secuencialmente las deudas de tránsito municipal para vehículos sin cache.
 * Usa la API de tránsito directamente (no SCI).
 */
export const useVehicleDebts = ({
  vehicles,
  ephemeralVehicles,
}: UseVehicleDebtsOptions): UseVehicleDebtsReturn => {

  // Estados
  const [loadingValidities, setLoadingValidities] = useState(false);
  const [loadingVehicles, setLoadingVehicles] = useState<Set<string>>(new Set());
  const [ephemeralDebtsState, setEphemeralDebts] = useState<Map<string, ValidityCacheEntry>>(new Map());

  // ✨ Memoizar ephemeralDebts para evitar cambios de referencia innecesarios
  // Serializar el Map a un string para comparación profunda
  const ephemeralDebtsSerialized = useMemo(() => {
    const entries = Array.from(ephemeralDebtsState.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, value]) => [key, value.cachedAt ?? 0, value.totalAmount ?? 0, value.hasDebts ?? false].join('|'));
    return entries.join('||');
  }, [ephemeralDebtsState]);

  // Ref para mantener la última referencia memoizada del Map
  const memoizedEphemeralDebtsRef = useRef<Map<string, ValidityCacheEntry>>(ephemeralDebtsState);
  const lastSerializedRef = useRef<string>(ephemeralDebtsSerialized);

  // Memoizar el Map original solo cuando realmente cambia el contenido
  const ephemeralDebts = useMemo(() => {
    // Si el contenido serializado no cambió, devolver la misma referencia
    if (lastSerializedRef.current === ephemeralDebtsSerialized) {
      return memoizedEphemeralDebtsRef.current;
    }
    
    // Si cambió, actualizar la referencia y devolver el nuevo Map
    lastSerializedRef.current = ephemeralDebtsSerialized;
    memoizedEphemeralDebtsRef.current = ephemeralDebtsState;
    return ephemeralDebtsState;
  }, [ephemeralDebtsSerialized, ephemeralDebtsState]);

  // Refs para control de procesamiento
  const hasLoadedRef = useRef<Set<string>>(new Set());
  const isProcessingRef = useRef(false);
  const processingVehiclesRef = useRef<Set<string>>(new Set());
  // ✨ Ref para control de concurrencia en carga paralela
  const activeRequestsRef = useRef(0);
  const MAX_CONCURRENT_REQUESTS = 3; // Procesar hasta 3 vehículos en paralelo

  // Memorizar vehículos que necesitan carga
  // Usar useMemo para evitar recalcular innecesariamente
  const vehiclesToLoad = useMemo(() => {
    const payableVehicles = [...vehicles, ...ephemeralVehicles];
    const vehicleKeysMap = new Map<string, VehicleForDebt>();

    payableVehicles.forEach((veh) => {
      const hasTranMunicipal = veh.validities?.some((v) => v.title === "Tran. Municipal");
      if (!hasTranMunicipal) return;

      const vehicleKey = `${veh.plate}-${veh.meta?.department}`;

      // Verificar si ya está cargado o en proceso
      if (hasLoadedRef.current.has(vehicleKey) || processingVehiclesRef.current.has(vehicleKey)) {
        return;
      }

      const cacheKey = buildValidityCacheKey({
        plate: veh.plate,
        department: veh.meta?.department,
        title: "Tran. Municipal",
      });

      // Solo agregar si no tiene cache y no está ya en el map
      if (cacheKey && !getCachedValidity(cacheKey) && !vehicleKeysMap.has(vehicleKey)) {
        vehicleKeysMap.set(vehicleKey, veh);
      }
    });

    return Array.from(vehicleKeysMap.values());
  }, [vehicles, ephemeralVehicles]);

  // Helper: Verificar si el vehículo ya está siendo procesado
  const isVehicleBeingProcessed = useCallback((vehicleKey: string): boolean => {
    return (
      processingVehiclesRef.current.has(vehicleKey) === true ||
      loadingVehicles.has(vehicleKey) === true ||
      hasLoadedRef.current.has(vehicleKey) === true
    );
  }, [loadingVehicles]);

  // Helper: Esperar por petición pendiente
  const waitForPendingRequest = useCallback(async (
    cacheKey: string,
    vehicleKey: string
  ): Promise<boolean> => {
    const pendingRequest = getPendingRequest(cacheKey);
    if (!pendingRequest) {
      return false;
    }

    setLoadingVehicles((prev) => new Set(prev).add(vehicleKey));

    let attempts = 0;
    const maxAttempts = 60;

    while (attempts < maxAttempts) {
      await new Promise((resolve) => setTimeout(resolve, 500));

      const cached = getCachedValidity(cacheKey);
      if (cached) {
        hasLoadedRef.current.add(vehicleKey);
        setLoadingVehicles((prev) => {
          const next = new Set(prev);
          next.delete(vehicleKey);
          return next;
        });
        return true;
      }

      const stillPending = getPendingRequest(cacheKey);
      if (!stillPending) {
        break;
      }

      attempts++;
    }

    const finalCache = getCachedValidity(cacheKey);
    return !!finalCache;
  }, []);

  // Helper: Validar y obtener información del vehículo
  const validateVehicleInfo = useCallback((vehicle: VehicleForDebt) => {
    const department = vehicle.meta?.department;
    if (!department) {
      throw new Error("Departamento no encontrado");
    }

    const city = vehicle.meta?.city?.toLowerCase() ?? "";

    if (!city) {
      throw new Error("Ciudad no encontrada");
    }

    return { department, city };
  }, []);

  // Helper: Guardar en cache desde TransitDebtEntity
  const saveToCache = useCallback((
    vehicle: VehicleForDebt,
    transitDebt: { totalAmount: number; totalDebts: number; raw?: any }
  ) => {
    const department = vehicle.meta?.department;
    if (!department) return;

    const deptInfo = getDepartamentalInformation(department.toLowerCase());
    if (!deptInfo) return;

    const cacheKeyForSave = buildValidityCacheKey({
      plate: vehicle.plate,
      department,
      title: "Tran. Municipal",
    });

    if (!cacheKeyForSave) {
      return;
    }

    const totalAmount = transitDebt.totalAmount ?? 0;

    // Mapear deuda de tránsito a formato de cache
    const municipalInformation = mapTransitDebtToMunicipalInformation(transitDebt as any);

    // ✨ Extraer debtYears de municipalInformation
    const debtYears = municipalInformation
      .map((m) => {
        const year = parseInt(m.validity.toString(), 10);
        return Number.isNaN(year) ? null : year;
      })
      .filter((year): year is number => year !== null && year > 1900 && year < 2100)
      .sort((a, b) => b - a); // Orden descendente

    // ✨ Calcular hasDebts DESPUÉS de extraer debtYears
    // Si hay debtYears, significa que hay deudas, incluso si totalDebts es 0
    const hasDebts = (transitDebt.totalDebts ?? 0) > 0 || (debtYears && debtYears.length > 0) || totalAmount > 0;

    const cacheEntry: ValidityCacheEntry = {
      validities: {
        departmentalInformation: [],
        municipalInformation,
      },
      deptInfo,
      plate: vehicle.plate,
      department,
      totalAmount,
      hasDebts,
      cachedAt: Date.now(),
      debtYears: debtYears.length > 0 ? debtYears : undefined,
    };

    setCachedValidity(cacheKeyForSave, cacheEntry);
  }, []);

  // Helper: Procesar un vehículo individual
  const processVehicle = useCallback(async (vehicle: VehicleForDebt) => {
    const vehicleKey = `${vehicle.plate}-${vehicle.meta?.department}`;
    const startTime = performance.now();

    if (isVehicleBeingProcessed(vehicleKey)) {
      return;
    }

    processingVehiclesRef.current.add(vehicleKey);

    const cacheKey = buildValidityCacheKey({
      plate: vehicle.plate,
      department: vehicle.meta?.department,
      title: "Tran. Municipal",
    });

    if (cacheKey) {
      const hasCache = await waitForPendingRequest(cacheKey, vehicleKey);
      if (hasCache) {
        processingVehiclesRef.current.delete(vehicleKey);
        return;
      }
    }

    setLoadingVehicles((prev) => new Set(prev).add(vehicleKey));

    try {
      const { city } = validateVehicleInfo(vehicle);

      // Llamar directamente a la API de tránsito (no SCI)
      const result = await searchTransitDebtAction({
        plate: vehicle.plate,
          municipio: city,
      });

      if (result.success && result.data) {
        saveToCache(vehicle, result.data);
      hasLoadedRef.current.add(vehicleKey);
      }
    } catch (error) {
      // Continuar con el siguiente vehículo aunque falle uno
    } finally {
      setLoadingVehicles((prev) => {
        const next = new Set(prev);
        next.delete(vehicleKey);
        return next;
      });
      processingVehiclesRef.current.delete(vehicleKey);
    }
  }, [isVehicleBeingProcessed, waitForPendingRequest, validateVehicleInfo, saveToCache]);

  // Memorizar la lista de vehículos a procesar para evitar procesamiento duplicado
  const vehiclesToProcess = useMemo(() => {
    // Filtrar vehículos que realmente necesitan ser procesados
    return vehiclesToLoad.filter((vehicle) => {
      const vehicleKey = `${vehicle.plate}-${vehicle.meta?.department}`;
      // No procesar si ya está cargado, en proceso, o no tiene la información necesaria
      return (
        !hasLoadedRef.current.has(vehicleKey) &&
        !processingVehiclesRef.current.has(vehicleKey) &&
        vehicle.meta?.department &&
        vehicle.meta?.city
      );
    });
  }, [vehiclesToLoad]);

  // ✨ Función para procesar vehículos en paralelo con límite de concurrencia
  const processVehiclesInParallel = useCallback(async (vehicles: VehicleForDebt[]) => {
    if (vehicles.length === 0) {
      return;
    }

    // Filtrar vehículos que realmente necesitan procesamiento
    const vehiclesToProcess = vehicles.filter((vehicle) => {
      const vehicleKey = `${vehicle.plate}-${vehicle.meta?.department}`;
      return !hasLoadedRef.current.has(vehicleKey) && !processingVehiclesRef.current.has(vehicleKey);
    });

    if (vehiclesToProcess.length === 0) {
      return;
    }

    // ✨ Procesar todos los vehículos en paralelo, pero limitando la concurrencia
    // Usar un semáforo simple para controlar cuántos requests están activos
    const processWithConcurrencyLimit = async (vehicle: VehicleForDebt): Promise<void> => {
      // Esperar hasta que haya espacio disponible
      while (activeRequestsRef.current >= MAX_CONCURRENT_REQUESTS) {
        await new Promise(resolve => setTimeout(resolve, 10)); // Esperar 10ms antes de verificar de nuevo
      }

      // Incrementar contador antes de procesar
      activeRequestsRef.current += 1;
      
      try {
        await processVehicle(vehicle);
      } finally {
        // Decrementar contador cuando termine (éxito o error)
        activeRequestsRef.current -= 1;
      }
    };

    // Procesar todos los vehículos en paralelo (con límite de concurrencia)
    await Promise.allSettled(vehiclesToProcess.map(processWithConcurrencyLimit));
  }, [processVehicle]);

  // Efecto para cargar vehículos sin cache
  useEffect(() => {
    const loadVehiclesWithoutCache = async () => {
      if (vehiclesToProcess.length === 0 || isProcessingRef.current) {
        return;
      }

      isProcessingRef.current = true;
      setLoadingValidities(true);

      // ✨ OPTIMIZADO: Procesar vehículos en paralelo (hasta MAX_CONCURRENT_REQUESTS a la vez)
      // Esto reduce significativamente el tiempo de carga inicial
      await processVehiclesInParallel(vehiclesToProcess);

      isProcessingRef.current = false;
      setLoadingValidities(false);
    };

    if (vehiclesToProcess.length > 0) {
      const timeoutId = setTimeout(() => {
        loadVehiclesWithoutCache();
      }, 200);

      return () => {
        clearTimeout(timeoutId);
      };
    }
  }, [vehiclesToProcess, processVehiclesInParallel]);

  // Memorizar vehículos con Tran. Municipal para evitar recalcular en cada render
  const vehiclesWithTranMunicipal = useMemo(() => {
    const payableVehicles = [...vehicles, ...ephemeralVehicles];
    return payableVehicles.filter((veh) =>
      veh.validities?.some((v) => v.title === "Tran. Municipal")
    );
  }, [vehicles, ephemeralVehicles]);

  // ✨ Efecto para marcar vehículos con cache como ya cargados
  // Esto evita que se muestre skeleton cuando el vehículo ya tiene cache (ej: recién creado)
  useEffect(() => {
    vehiclesWithTranMunicipal.forEach((veh) => {
      const vehicleKey = `${veh.plate}-${veh.meta?.department}`;
      
      // Si ya está marcado como cargado, no hacer nada
      if (hasLoadedRef.current.has(vehicleKey)) {
        return;
      }

      const isEphemeral = veh.id?.startsWith("ephemeral-");
      const cacheKey = buildValidityCacheKey({
        plate: veh.plate,
        department: veh.meta?.department,
        title: "Tran. Municipal",
      });

      if (!cacheKey) return;

      // Verificar si tiene cache (efímero o persistente)
      const hasCache = isEphemeral
        ? ephemeralDebts.has(getEphemeralDebtKey(veh.plate, veh.meta?.department ?? ""))
        : getCachedValidity(cacheKey) !== null;

      // Si tiene cache, marcarlo como ya cargado para evitar skeleton
      if (hasCache) {
        hasLoadedRef.current.add(vehicleKey);
        // También remover del estado de loading si está ahí
        setLoadingVehicles((prev) => {
          const next = new Set(prev);
          next.delete(vehicleKey);
          return next;
        });
      }
    });
  }, [vehiclesWithTranMunicipal, ephemeralDebts]);

  // Refs para evitar dependencias circulares en el intervalo
  const loadingVehiclesRef = useRef<Set<string>>(loadingVehicles);
  const ephemeralDebtsRef = useRef<Map<string, ValidityCacheEntry>>(ephemeralDebts);
  const vehiclesWithTranMunicipalRef = useRef(vehiclesWithTranMunicipal);
  
  // Actualizar refs cuando cambian los valores
  useEffect(() => {
    loadingVehiclesRef.current = loadingVehicles;
  }, [loadingVehicles]);

  useEffect(() => {
    ephemeralDebtsRef.current = ephemeralDebts;
  }, [ephemeralDebts]);

  useEffect(() => {
    vehiclesWithTranMunicipalRef.current = vehiclesWithTranMunicipal;
  }, [vehiclesWithTranMunicipal]);

  // Efecto para monitorear peticiones pendientes
  useEffect(() => {
    // Función para verificar y actualizar estados de carga
    const checkAndUpdateLoadingStates = () => {
      let hasChanges = false;
      const newLoadingVehicles = new Set(loadingVehiclesRef.current);
      const currentEphemeralDebts = ephemeralDebtsRef.current;
      const currentVehicles = vehiclesWithTranMunicipalRef.current;

      currentVehicles.forEach((veh) => {
        const isEphemeral = veh.id?.startsWith("ephemeral-");
        const cacheKey = buildValidityCacheKey({
          plate: veh.plate,
          department: veh.meta?.department,
          title: "Tran. Municipal",
        });

        if (!cacheKey) return;

        const vehicleKey = `${veh.plate}-${veh.meta?.department}`;
        const hasPendingRequest = getPendingRequest(cacheKey) !== null;

        const hasCache = isEphemeral
          ? currentEphemeralDebts.has(getEphemeralDebtKey(veh.plate, veh.meta?.department ?? ""))
          : getCachedValidity(cacheKey) !== null;

        const isInLoadingState = newLoadingVehicles.has(vehicleKey);

        if (hasPendingRequest && !hasCache && !isInLoadingState) {
          newLoadingVehicles.add(vehicleKey);
          hasChanges = true;
        }

        if (!hasPendingRequest && hasCache && isInLoadingState) {
          newLoadingVehicles.delete(vehicleKey);
          hasLoadedRef.current.add(vehicleKey);
          hasChanges = true;
        }
      });

      if (hasChanges) {
        setLoadingVehicles(newLoadingVehicles);
      }
    };

    // Ejecutar inmediatamente solo si hay vehículos
    if (vehiclesWithTranMunicipal.length > 0) {
      checkAndUpdateLoadingStates();
    }

    // Configurar intervalo solo si hay vehículos con Tran. Municipal
    if (vehiclesWithTranMunicipal.length === 0) {
      return;
    }
    
    // Usar intervalo más largo para reducir llamadas (2000ms en lugar de 1000ms)
    const intervalId = setInterval(checkAndUpdateLoadingStates, 2000);

    return () => {
      clearInterval(intervalId);
    };
  }, [vehiclesWithTranMunicipal.length]); // Solo dependemos de la longitud, no del array completo

  return {
    loadingValidities,
    loadingVehicles,
    ephemeralDebts,
    setEphemeralDebts,
  };
};

