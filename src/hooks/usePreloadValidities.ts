'use client';

import { useCallback, useRef, useState, useEffect, useMemo } from 'react';
import { getDepartamentalInformation } from '@/helpers/departamental-information';
import {
  buildValidityCacheKey,
  getCachedValidity,
  setCachedValidity,
  registerPendingRequest,
  clearPendingRequest,
  cancelPendingRequest,
  getPendingRequest,
} from '@/utils/validityCache';
import { VehicleData } from '@/types/validity.types';
import { searchTransitDebtAction } from '@/actions/transit/search-transit-debt.action';

interface PreloadStats {
  total: number;
  completed: number;
  failed: number;
  skipped: number;
}

interface UsePreloadValiditiesOptions {
  enabled?: boolean;
  maxConcurrent?: number;
  onProgress?: (stats: PreloadStats) => void;
}

/**
 * Hook para precargar valididades de vehículos en background
 *
 * Características:
 * - Procesa vehículos en batches con límite concurrente
 * - Prioriza vehículos con deudas municipales
 * - Usa requestIdleCallback para no bloquear la UI
 * - Verifica cache antes de hacer peticiones
 * - Maneja errores gracefully
 *
 * @example
 * ```tsx
 * const { startPreload, isPreloading, stats } = usePreloadValidities({
 *   enabled: vehicles.length > 0
 * });
 *
 * useEffect(() => {
 *   if (vehicles.length > 0) {
 *     startPreload(vehicles);
 *   }
 * }, [vehicles, startPreload]);
 * ```
 */
export const usePreloadValidities = ({
  enabled = true,
  maxConcurrent = 3,
  onProgress,
}: UsePreloadValiditiesOptions = {}) => {
  const [isPreloading, setIsPreloading] = useState(false);
  const [stats, setStats] = useState<PreloadStats>({
    total: 0,
    completed: 0,
    failed: 0,
    skipped: 0,
  });

  const queueRef = useRef<VehicleData[]>([]);
  const activeRef = useRef(0);
  const isActiveRef = useRef(false);
  const statsRef = useRef<PreloadStats>({ total: 0, completed: 0, failed: 0, skipped: 0 });
  // Mapa de AbortControllers por vehículo para poder cancelar peticiones específicas
  const abortControllersRef = useRef<Map<string, AbortController>>(new Map());
  // Ref para mantener la referencia más reciente de processQueue
  const processQueueRef = useRef<(() => Promise<void>) | null>(null);
  const processedVehicles = useMemo(() => new Set<string>(), []);

  const getVehicleCacheKey = useCallback((vehicle: VehicleData) => {
    const plate = vehicle.plate;
    const department = vehicle.meta?.department;
    if (!plate || !department) {
      return null;
    }
    return `${plate}-${department}`;
  }, []);

  const hasVehicleBeenProcessed = useCallback(
    (vehicle: VehicleData) => {
      const key = getVehicleCacheKey(vehicle);
      if (!key) {
        return false;
      }
      return processedVehicles.has(key);
    },
    [getVehicleCacheKey, processedVehicles]
  );

  const markVehicleProcessed = useCallback(
    (vehicle: VehicleData) => {
      const key = getVehicleCacheKey(vehicle);
      if (key) {
        processedVehicles.add(key);
      }
    },
    [getVehicleCacheKey, processedVehicles]
  );

  /**
   * Prioriza vehículos para precarga:
   * 1. Vehículos con deudas IMP_MUNICIPAL (Tran. Municipal)
   * 2. Vehículos más recientes
   * 3. Resto
   */
  const prioritizeVehicles = useCallback((vehicles: VehicleData[]): VehicleData[] => {
    return [...vehicles].sort((a, b) => {
      // Prioridad 1: Vehículos con "Tran. Municipal" en validities
      const aHasTranMunicipal = a.validities?.some((v) => v.title === 'Tran. Municipal');
      const bHasTranMunicipal = b.validities?.some((v) => v.title === 'Tran. Municipal');

      if (aHasTranMunicipal && !bHasTranMunicipal) return -1;
      if (!aHasTranMunicipal && bHasTranMunicipal) return 1;

      // Prioridad 2: Vehículos con departamento (necesario para la consulta)
      const aHasDepartment = !!a.meta?.department;
      const bHasDepartment = !!b.meta?.department;

      if (aHasDepartment && !bHasDepartment) return -1;
      if (!aHasDepartment && bHasDepartment) return 1;

      return 0;
    });
  }, []);

  // Helper: Validar datos del vehículo
  const validateVehicleData = (vehicle: VehicleData): { plate: string; department: string; city: string } | null => {
    const plate = vehicle.plate;
    const department = vehicle.meta?.department;
    const city = vehicle.meta?.city?.trim();

    if (!plate || !department || !city) {
      return null;
    }

    return { plate, department, city };
  };

  // Helper: Verificar si hay cache o petición existente
  const checkCacheAndExistingRequest = (
    cacheKey: string | null,
    vehicle: VehicleData
  ): { shouldSkip: boolean; shouldCancel: boolean } => {
    if (!cacheKey) {
      return { shouldSkip: false, shouldCancel: false };
    }

    if (getCachedValidity(cacheKey)) {
      statsRef.current.skipped += 1;
      updateStats();
      markVehicleProcessed(vehicle);
      return { shouldSkip: true, shouldCancel: false };
    }

    const existingRequest = getPendingRequest(cacheKey);
    if (existingRequest) {
      existingRequest.abort();
      cancelPendingRequest(cacheKey);
      statsRef.current.skipped += 1;
      updateStats();
      markVehicleProcessed(vehicle);
      return { shouldSkip: true, shouldCancel: true };
    }

    return { shouldSkip: false, shouldCancel: false };
  };

  // Helper: Verificar si fue cancelado
  const checkIfCancelled = (abortController: AbortController): void => {
    if (abortController.signal.aborted) {
      throw new Error('Petición cancelada');
    }
  };

  // Helper: Obtener información del departamento
  const getDepartmentInfo = (department: string) => {
    const deptInfo = getDepartamentalInformation(department.toLowerCase());
    if (!deptInfo) {
      throw new Error(`Departamento no encontrado: ${department}`);
    }
    return deptInfo;
  };

  // Helper: Consultar deuda de tránsito
  const fetchTransitDebt = async (plate: string, city: string) => {
    const result = await searchTransitDebtAction({ plate, municipio: city });

    if (!result.success || !result.data) {
      throw new Error(result.error ?? 'Error al consultar deuda de tránsito');
    }

    return result.data;
  };

  // Helper: Guardar en cache
  const saveToCache = (cacheKey: string | null, deptInfo: any, plate: string, department: string, transitDebt: any) => {
    if (!cacheKey) return;

    const totalAmount = transitDebt.totalAmount ?? 0;

    // ✨ Extraer debtYears desde el raw de transitDebt si está disponible
    let debtYears: number[] | undefined;
    if (transitDebt.raw) {
      const raw = transitDebt.raw;
      const owner = transitDebt.owner ?? raw.propietario;

      // Intentar obtener detalles desde owner.detalle primero
      let detalles: unknown[] = Array.isArray(owner?.detalle) ? owner.detalle : [];

      // Si no hay detalles en owner.detalle, intentar desde raw.deudas
      if (!detalles.length && Array.isArray(raw.deudas) && raw.deudas.length > 0) {
        detalles = raw.deudas.filter((d: unknown) => d !== null && d !== undefined);
      }

      // Extraer años de vigencia de los detalles
      if (detalles.length > 0) {
        debtYears = detalles
          .map((detalle: unknown) => {
            const d = detalle as Record<string, unknown>;
            const vigenciaValue = d.vigencia ?? d.vige_liqui ?? d.vigeLiqui ?? null;
            const vigencia = vigenciaValue != null ? Number(vigenciaValue) : 0;
            return vigencia > 1900 && vigencia < 2100 ? vigencia : null;
          })
          .filter((year): year is number => year !== null)
          .sort((a, b) => b - a); // Orden descendente

        // Eliminar duplicados
        debtYears = Array.from(new Set(debtYears));
      }
    }

    // ✨ Calcular hasDebts DESPUÉS de extraer debtYears
    // Si hay debtYears, significa que hay deudas, incluso si totalDebts es 0
    const hasDebts = (transitDebt.totalDebts ?? 0) > 0 || (debtYears && debtYears.length > 0) || totalAmount > 0;

    setCachedValidity(cacheKey, {
      validities: null,
      deptInfo,
      plate,
      department,
      totalAmount,
      hasDebts,
      cachedAt: Date.now(),
      debtYears: debtYears && debtYears.length > 0 ? debtYears : undefined,
    });
  };

  // Helper: Limpiar registro de petición
  const cleanupRequest = (cacheKey: string | null) => {
    if (!cacheKey) return;
    clearPendingRequest(cacheKey);
    abortControllersRef.current.delete(cacheKey);
  };

  // Helper: Detectar error de cancelación
  const isCancelError = (error: any, abortController: AbortController): boolean => {
    const errorMessage = error?.message ?? '';
    return (
      errorMessage.includes('cancelada') ||
      errorMessage.includes('cancel') ||
      errorMessage.includes('abort') ||
      errorMessage.includes('ERR_CANCELED') ||
      abortController.signal.aborted
    );
  };

  // Helper: Procesar respuesta exitosa
  const handleSuccess = (
    cacheKey: string | null,
    vehicle: VehicleData,
    deptInfo: any,
    plate: string,
    department: string,
    transitDebt: any
  ) => {
    saveToCache(cacheKey, deptInfo, plate, department, transitDebt);
    cleanupRequest(cacheKey);
    statsRef.current.completed += 1;
    updateStats();
    markVehicleProcessed(vehicle);
  };

  // Helper: Reintentar petición
  const retryRequest = async (
    plate: string,
    city: string,
    department: string,
    cacheKey: string | null,
    vehicle: VehicleData,
    abortController: AbortController
  ): Promise<boolean> => {
    await new Promise((resolve) => setTimeout(resolve, 2000));

    const deptInfo = getDepartmentInfo(department);
    checkIfCancelled(abortController);

    const transitDebt = await fetchTransitDebt(plate, city);
    handleSuccess(cacheKey, vehicle, deptInfo, plate, department, transitDebt);

    return true;
  };

  // Helper: Procesar petición principal
  const processRequest = async (
    plate: string,
    city: string,
    department: string,
    cacheKey: string | null,
    vehicle: VehicleData,
    abortController: AbortController
  ): Promise<boolean> => {
    const deptInfo = getDepartmentInfo(department);
    checkIfCancelled(abortController);

    const transitDebt = await fetchTransitDebt(plate, city);
    checkIfCancelled(abortController);

    handleSuccess(cacheKey, vehicle, deptInfo, plate, department, transitDebt);
    return true;
  };

  /**
   * Actualiza las estadísticas y notifica al callback
   */
  const updateStats = useCallback(() => {
    const newStats = { ...statsRef.current };
    setStats(newStats);
    onProgress?.(newStats);
  }, [onProgress]);

  /**
   * Precarga valididades para un vehículo específico
   */
  const preloadVehicle = useCallback(
    async (vehicle: VehicleData): Promise<boolean> => {
      const vehicleData = validateVehicleData(vehicle);
      if (!vehicleData) {
        statsRef.current.skipped += 1;
        updateStats();
        return false;
      }

      const { plate, department, city } = vehicleData;
      const cacheKey = buildValidityCacheKey({
        plate,
        department,
        title: 'Tran. Municipal',
      });

      const { shouldSkip } = checkCacheAndExistingRequest(cacheKey, vehicle);
      if (shouldSkip) {
        return false;
      }

      const abortController = new AbortController();
      if (cacheKey) {
        registerPendingRequest(cacheKey, abortController);
        abortControllersRef.current.set(cacheKey, abortController);
      }

      try {
        const result = await processRequest(plate, city, department, cacheKey, vehicle, abortController);
        return result;
      } catch (error: any) {
        cleanupRequest(cacheKey);

        if (isCancelError(error, abortController)) {
          statsRef.current.skipped += 1;
          updateStats();
          markVehicleProcessed(vehicle);
          return false;
        }

        try {
          const result = await retryRequest(plate, city, department, cacheKey, vehicle, abortController);
          return result;
        } catch {
          cleanupRequest(cacheKey);
          statsRef.current.failed += 1;
          updateStats();
          return false;
        }
      }
    },
    [markVehicleProcessed, updateStats]
  );

  /**
   * Procesa la cola de vehículos con límite concurrente
   */
  const processQueue = useCallback(async () => {
    while (queueRef.current.length > 0 && activeRef.current < maxConcurrent) {
      const vehicle = queueRef.current.shift();
      if (!vehicle) break;

      activeRef.current += 1;

      preloadVehicle(vehicle).finally(() => {
        activeRef.current -= 1;
        const newRemainingInQueue = queueRef.current.length;
        const newActive = activeRef.current;

        // Procesar siguiente vehículo si hay más en la cola
        if (newRemainingInQueue > 0 && newActive < maxConcurrent && isActiveRef.current) {
          // Usar el ref para asegurar que siempre se use la versión más reciente de processQueue
          const processQueueFn = processQueueRef.current;
          if (processQueueFn) {
            // Usar setTimeout con 0 para asegurar que se ejecute en el siguiente ciclo del event loop
            setTimeout(() => {
              // Verificar nuevamente que aún hay vehículos y que no se alcanzó el límite
              if (queueRef.current.length > 0 && activeRef.current < maxConcurrent && isActiveRef.current) {
                processQueueFn();
              }
            }, 0);
          }
        }

        if (activeRef.current === 0 && newRemainingInQueue === 0) {
          // Cola vacía y todas las peticiones completadas
          setIsPreloading(false);
          isActiveRef.current = false;
        }
      });
    }
  }, [maxConcurrent, preloadVehicle]);

  // Actualizar el ref cada vez que processQueue cambie
  useEffect(() => {
    processQueueRef.current = processQueue;
  }, [processQueue]);

  /**
   * Inicia la precarga de valididades para los vehículos proporcionados
   */
  const startPreload = useCallback(
    (vehicles: VehicleData[]) => {
      if (!enabled || vehicles.length === 0) {
        return;
      }

      if (isActiveRef.current) {
        return;
      }

      // Filtrar solo vehículos con "Tran. Municipal" en validities
      const vehiclesWithTranMunicipal = vehicles.filter(
        (v) => v.validities?.some((val) => val.title === 'Tran. Municipal') && !hasVehicleBeenProcessed(v)
      );

      if (vehiclesWithTranMunicipal.length === 0) {
        return;
      }

      // Priorizar vehículos
      const prioritized = prioritizeVehicles(vehiclesWithTranMunicipal);

      // Inicializar estadísticas
      statsRef.current = {
        total: prioritized.length,
        completed: 0,
        failed: 0,
        skipped: 0,
      };
      setStats(statsRef.current);

      queueRef.current = prioritized;
      isActiveRef.current = true;

      // Usar requestIdleCallback para no bloquear la UI
      if (typeof globalThis !== 'undefined' && 'requestIdleCallback' in globalThis) {
        (globalThis as any).requestIdleCallback(
          () => {
            setIsPreloading(true);
            processQueue();
          },
          { timeout: 5000 }
        );
      } else {
        // Fallback para navegadores sin soporte
        setTimeout(() => {
          setIsPreloading(true);
          processQueue();
        }, 1000);
      }
    },
    [enabled, prioritizeVehicles, processQueue, hasVehicleBeenProcessed, maxConcurrent]
  );

  /**
   * Cancela la precarga en progreso
   */
  const cancelPreload = useCallback(() => {
    // Cancelar todas las peticiones activas
    abortControllersRef.current.forEach((controller, key) => {
      if (!controller.signal.aborted) {
        controller.abort();
        cancelPendingRequest(key);
      }
    });
    abortControllersRef.current.clear();

    // Solo cancelar si realmente hay algo en progreso
    if (isActiveRef.current || queueRef.current.length > 0) {
      queueRef.current = [];
      isActiveRef.current = false;
      setIsPreloading(false);
    }
  }, []);

  // Limpiar al desmontar
  useEffect(() => {
    return () => {
      // ✨ MODIFICADO: NO cancelar peticiones en progreso
      // Solo limpiar el estado interno (cola, flags) pero dejar que las peticiones terminen
      // Esto permite que las peticiones continúen en background y se guarden en cache
      const hasActiveRequests = abortControllersRef.current.size > 0;
      const activeCount = activeRef.current;

      // ✨ IMPORTANTE: Si hay peticiones activas, NO limpiar la cola ni isActiveRef
      // Esto permite que las peticiones en progreso puedan procesar el siguiente vehículo cuando terminen
      if (hasActiveRequests || activeCount > 0) {
        // Solo limpiar el estado de UI, pero mantener la cola y el flag activo
        setIsPreloading(false);
      } else {
        // Solo limpiar si no hay peticiones activas
        queueRef.current = [];
        isActiveRef.current = false;
        setIsPreloading(false);
      }

      // NO cancelar abortControllers - dejar que las peticiones terminen naturalmente
      // Las peticiones en progreso continuarán y se guardarán en cache cuando terminen
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return {
    startPreload,
    cancelPreload,
    isPreloading,
    stats,
  };
};
