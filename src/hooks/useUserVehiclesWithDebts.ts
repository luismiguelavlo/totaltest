"use client";

import { useEffect, useRef, useState } from "react";
import { UserVehicle } from "@/core/entities/vehicle.entity";
import { getUserVehiclesUseCase } from "@/core/use-cases/vehicles/get-user-vehicles.use-case";
import { totalBackendFetcher } from "@/config/total_backend.adapter";
import { getCachedVehicles } from "@/utils/entitiesCache";

interface UseUserVehiclesWithDebtsResult {
  userVehiclesWithDebts: UserVehicle[];
  removeVehicle: (vehicleId: string) => void;
  refetch: () => Promise<void>;
}

/**
 * Hook responsable de cargar los vehículos del usuario junto con sus deudas,
 * utilizando el caso de uso `getUserVehiclesUseCase`. La carga se realiza
 * solo una vez por sesión de componente.
 */
export const useUserVehiclesWithDebts = (): UseUserVehiclesWithDebtsResult => {
  const [userVehiclesWithDebts, setUserVehiclesWithDebts] = useState<UserVehicle[]>([]);
  const hasLoadedRef = useRef(false);
  const loadingPromiseRef = useRef<Promise<void> | null>(null);

  const loadUserVehicles = async () => {
    try {
      const response = await getUserVehiclesUseCase(totalBackendFetcher);
      setUserVehiclesWithDebts(response.data.vehicles);
      hasLoadedRef.current = true;
    } catch {
      // El error ya se maneja en el caso de uso; aquí no interrumpimos la UI.
    } finally {
      loadingPromiseRef.current = null;
    }
  };

  useEffect(() => {
    // ✨ MEJORADO: Verificar cache primero antes de cargar desde API
    const cachedVehicles = getCachedVehicles();
    if (cachedVehicles && cachedVehicles.length > 0) {
      setUserVehiclesWithDebts(cachedVehicles);
      hasLoadedRef.current = true;
      return;
    }

    if (hasLoadedRef.current || loadingPromiseRef.current) {
      return;
    }

    const promise = loadUserVehicles();
    loadingPromiseRef.current = promise;
  }, []);

  /**
   * Compara dos arrays de vehículos para determinar si son diferentes
   */
  const areVehiclesDifferent = (prev: UserVehicle[], cached: UserVehicle[]): boolean => {
    if (prev.length !== cached.length) {
      return true;
    }

    const prevIds = new Set(prev.map(v => v.id));
    const cachedIds = new Set(cached.map(v => v.id));

    if (prevIds.size !== cachedIds.size) {
      return true;
    }

    return !Array.from(prevIds).every(id => cachedIds.has(id));
  };

  /**
   * Actualiza el estado de vehículos si hay diferencias con el cache
   */
  const updateVehiclesIfDifferent = (cachedVehicles: UserVehicle[]): void => {
    setUserVehiclesWithDebts(prev => {
      if (areVehiclesDifferent(prev, cachedVehicles)) {
        return cachedVehicles;
      }
      return prev;
    });
  };

  /**
   * Maneja cambios en el storage (eventos entre tabs/windows)
   */
  const handleStorageChange = (e: StorageEvent): void => {
    // Solo procesar cambios en el cache de vehículos
    if (e.key !== 'totalapp_vehicles_cache') {
      return;
    }

    const cachedVehicles = getCachedVehicles();
    if (cachedVehicles) {
      updateVehiclesIfDifferent(cachedVehicles);
    }
  };

  /**
   * Maneja cambios en el cache del mismo tab (evento personalizado)
   */
  const handleCustomStorageChange = (): void => {
    const cachedVehicles = getCachedVehicles();
    if (cachedVehicles) {
      updateVehiclesIfDifferent(cachedVehicles);
    }
  };

  // ✨ NUEVO: Escuchar cambios en el cache usando storage event
  useEffect(() => {
    // Escuchar eventos de storage (funciona entre tabs/windows)
    window.addEventListener('storage', handleStorageChange);
    
    // Escuchar evento personalizado que se dispara cuando se actualiza el cache
    window.addEventListener('vehiclesCacheUpdated', handleCustomStorageChange);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('vehiclesCacheUpdated', handleCustomStorageChange);
    };
  }, []);

  // ✨ NUEVO: Método para eliminar un vehículo del estado local
  const removeVehicle = (vehicleId: string) => {
    setUserVehiclesWithDebts(prev => prev.filter(v => v.id !== vehicleId));
  };

  // ✨ NUEVO: Método para recargar los vehículos
  const refetch = async () => {
    hasLoadedRef.current = false;
    loadingPromiseRef.current = null;
    // Limpiar el cache del use case para forzar recarga
    const { clearVehiclesCache } = await import("@/utils/entitiesCache");
    clearVehiclesCache();
    await loadUserVehicles();
  };

  return { 
    userVehiclesWithDebts,
    removeVehicle,
    refetch,
  };
};


