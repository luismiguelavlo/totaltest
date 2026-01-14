"use client";

import { useEffect, useRef } from "react";
import { useVehicles, usePreloadValidities } from "@/hooks";
import { buildValidityCacheKey, getCachedValidity } from "@/utils/validityCache";
import { VehicleData } from "@/types/validity.types";

interface UseValiditiesPreloadProps {
  /** Si el usuario está en modo invitado */
  isGuestMode: boolean;
  /** Si el usuario está autenticado */
  isAuthenticated: boolean;
}

interface UseValiditiesPreloadReturn {
  /** Vehículos desde Redux */
  vehiclesFromRedux: VehicleData[];
  /** Si se está precargando valididades */
  isPreloadingValidities: boolean;
}

/**
 * Hook para gestionar la precarga de valididades de vehículos en background.
 * Extrae la lógica de precarga secuencial del componente principal.
 */
export const useValiditiesPreload = ({
  isGuestMode,
  isAuthenticated,
}: UseValiditiesPreloadProps): UseValiditiesPreloadReturn => {
  // Hook para gestionar vehículos en Redux
  const { vehicles: vehiclesFromRedux } = useVehicles();

  // Hook para precargar valididades en background
  // ✨ OPTIMIZADO: Aumentado de 1 a 3 para procesar en paralelo y reducir tiempo de carga
  const { startPreload, isPreloading: isPreloadingValidities } = usePreloadValidities({
    enabled: !isGuestMode && isAuthenticated,
    maxConcurrent: 3, // Procesar hasta 3 vehículos en paralelo
  });

  // Refs para control de precarga
  const hasPreloadedRef = useRef(false);
  const startPreloadRef = useRef(startPreload);
  const previousVehiclesCountRef = useRef(0);

  // Actualizar ref cuando startPreload cambie
  useEffect(() => {
    startPreloadRef.current = startPreload;
  }, [startPreload]);

  // Efecto para precargar valididades cuando los vehículos estén disponibles
  useEffect(() => {
    if (
      isGuestMode ||
      !isAuthenticated ||
      vehiclesFromRedux.length === 0 ||
      hasPreloadedRef.current
    ) {
      return;
    }

    // Verificar si hay vehículos sin cache válido (incluyendo cache expirado)
    const vehiclesNeedingPreload = vehiclesFromRedux.filter((v) => {
      const cacheKey = buildValidityCacheKey({
        plate: v.plate,
        department: v.meta?.department,
        title: "Tran. Municipal",
      });
      // getCachedValidity ya retorna null si el cache está expirado
      const hasValidCache = cacheKey ? !!getCachedValidity(cacheKey) : false;
      return cacheKey && !hasValidCache;
    });

    // Si no hay vehículos que necesiten precarga, no hacer nada
    if (vehiclesNeedingPreload.length === 0) {
      return;
    }

    // ✅ OPTIMIZADO: Usar requestIdleCallback si está disponible, sino timeout reducido a 500ms
    const preloadValidities = () => {
      startPreloadRef.current(vehiclesNeedingPreload);
      hasPreloadedRef.current = true;
    };

    let cleanup: (() => void) | undefined;
    const scheduleStartTime = performance.now();

    if (typeof globalThis !== 'undefined' && 'requestIdleCallback' in globalThis) {
      // Usar requestIdleCallback para precargar cuando el navegador esté inactivo
      const idleCallbackId = (globalThis as any).requestIdleCallback(preloadValidities, { timeout: 500 });
      cleanup = () => {
        (globalThis as any).cancelIdleCallback(idleCallbackId);
        const scheduleTime = performance.now() - scheduleStartTime;
        const _cancelTime = scheduleTime;
      };
    } else {
      // Fallback: timeout reducido de 2000ms a 500ms para carga más rápida
      const timeoutId = setTimeout(preloadValidities, 500);
      cleanup = () => {
        clearTimeout(timeoutId);
        const scheduleTime = performance.now() - scheduleStartTime;
        const _cancelTime = scheduleTime;
      };
    }

    return cleanup;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isGuestMode, isAuthenticated, vehiclesFromRedux.length]);

  // Resetear el flag cuando se añaden nuevos vehículos
  useEffect(() => {
    const currentCount = vehiclesFromRedux.length;
    const previousCount = previousVehiclesCountRef.current;

    if (currentCount > previousCount && currentCount > 0) {
      const uncachedVehicles = vehiclesFromRedux.filter((v) => {
        const cacheKey = buildValidityCacheKey({
          plate: v.plate,
          department: v.meta?.department,
          title: "Tran. Municipal",
        });
        return cacheKey && !getCachedValidity(cacheKey);
      });

      if (uncachedVehicles.length > 0) {
        hasPreloadedRef.current = false;
      }
    }

    previousVehiclesCountRef.current = currentCount;
  }, [vehiclesFromRedux.length]);

  return {
    vehiclesFromRedux,
    isPreloadingValidities,
  };
};

