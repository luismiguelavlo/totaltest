'use client';

import { useState, useCallback, useEffect, useRef, useTransition } from 'react';
import { getUserVehiclesAction } from '@/actions/vehicles/get-user-vehicles.action';
import { mapUserVehicleToVehicleData } from '@/infraestructure/mappers/vehicles-me.mappers';
import { useVehicles, useAuth } from '@/hooks';
import { getCachedVehicles, setCachedVehicles } from '@/utils/entitiesCache';
import { logAuthError } from '@/utils/error-logger';

// ✅ Refs compartidos a nivel de módulo para evitar llamadas duplicadas
// Patrón consistente con useImmovables y useUserProfile
const fetchingVehiclesPromiseRef = { current: null as Promise<void> | null };

/**
 * Hook personalizado para obtener y gestionar los vehículos del usuario autenticado.
 *
 * Este hook proporciona funcionalidad para:
 * - Cargar vehículos del usuario desde la API
 * - Actualizar el estado de Redux con los vehículos cargados
 * - Manejar estados de carga y errores
 * - Recargar vehículos cuando sea necesario
 *
 * @public
 * @example
 * ```tsx
 * const {
 *   loading,
 *   error,
 *   fetchVehicles,
 *   refetch
 * } = useUserVehicles();
 *
 * useEffect(() => {
 *   fetchVehicles();
 * }, []);
 * ```
 */
export const useUserVehicles = () => {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const { vehicles, set: setVehicles, append: appendVehicles } = useVehicles();
  const { isAuthenticated, isGuestMode } = useAuth();

  // Ref para evitar múltiples llamadas simultáneas
  const fetchingRef = useRef(false);
  // Ref para trackear si ya se cargaron los vehículos
  const loadedRef = useRef(false);
  // ✅ Ref para vehicles.length (evita dependencias innecesarias en useCallback)
  // Patrón consistente con useUserProfile que usa profileRef
  const vehiclesLengthRef = useRef(vehicles.length);

  // Actualizar ref cuando cambia vehicles.length
  useEffect(() => {
    vehiclesLengthRef.current = vehicles.length;
  }, [vehicles.length]);
  // Estado de paginación
  const [pagination, setPagination] = useState<{
    currentPage: number;
    hasNext: boolean;
    isLoadingMore: boolean;
  }>({
    currentPage: 1,
    hasNext: false,
    isLoadingMore: false,
  });

  /**
   * Obtiene los vehículos del usuario autenticado y los actualiza en Redux
   *
   * Carga la primera página (4 vehículos por defecto) para infinite scroll
   *
   * @returns Promise que resuelve cuando la carga se completa
   * @throws Error si la petición falla
   */
  const fetchVehicles = useCallback(async () => {
    // No cargar si es modo invitado o no está autenticado
    if (isGuestMode || !isAuthenticated) {
      return;
    }

    // ✅ CRÍTICO: Reutilizar promesa si ya existe (previene race conditions)
    // Patrón consistente con useImmovables - verificar promesa PRIMERO
    if (fetchingVehiclesPromiseRef.current) {
      return fetchingVehiclesPromiseRef.current;
    }

    // Evitar múltiples llamadas simultáneas
    if (fetchingRef.current) {
      return;
    }

    // ✨ NUEVO: Verificar cache primero (solo para carga inicial)
    // Para infinite scroll, siempre cargamos desde la API la primera página
    // para obtener la metadata de paginación correcta
    const cachedVehicles = getCachedVehicles();
    // ⚠️ IMPORTANTE: Solo usar cache si Redux está vacío y hay cache
    // Si ya hay vehículos en Redux, no usar cache (puede estar desactualizado)
    // ✅ Usar ref para evitar dependencia innecesaria en useCallback
    if (cachedVehicles !== null && vehiclesLengthRef.current === 0) {
      // Mapear UserVehicle[] a VehicleData[] desde cache (incluyendo [])
      const vehiclesData = cachedVehicles.map(mapUserVehicleToVehicleData);
      setVehicles(vehiclesData);
      loadedRef.current = true;
      
      // ✅ FIX: Si el cache tiene exactamente 4 vehículos (límite de página),
      // debemos verificar la paginación real desde la API para saber si hay más páginas
      // Esto evita el problema donde se muestran solo 4 vehículos cuando hay más
      if (cachedVehicles.length === 4) {
        // Hacer una llamada silenciosa a la API solo para obtener la metadata de paginación
        // No reemplazamos los vehículos del cache, solo actualizamos la paginación
        startTransition(async () => {
          try {
            const result = await getUserVehiclesAction({ page: 1, limit: 4 });
            if (result.success && result.data && result.data.data.pagination) {
              // Actualizar solo la paginación, mantener los vehículos del cache
              setPagination({
                currentPage: result.data.data.pagination.page,
                hasNext: result.data.data.pagination.hasNext,
                isLoadingMore: false,
              });
            } else {
              // Si falla, asumir que hay más páginas para permitir que el infinite scroll intente cargar
              setPagination({
                currentPage: 1,
                hasNext: true,
                isLoadingMore: false,
              });
            }
          } catch {
            // Si falla, asumir que hay más páginas para permitir que el infinite scroll intente cargar
            setPagination({
              currentPage: 1,
              hasNext: true,
              isLoadingMore: false,
            });
          }
        });
      } else {
        // Si tiene menos de 4 vehículos, definitivamente no hay más páginas
        setPagination({
          currentPage: 1,
          hasNext: false,
          isLoadingMore: false,
        });
      }
      return; // Usar cache (aunque sea vacío), pero verificar paginación si es necesario
    }

    fetchingRef.current = true;
    setError(null);

    // ✅ CRÍTICO: Crear promesa y guardarla inmediatamente para deduplicación
    // Patrón consistente con useImmovables - evita race conditions
    const fetchPromise = (async () => {
      startTransition(async () => {
        try {
          const result = await getUserVehiclesAction({ page: 1, limit: 4 });

          if (result.success && result.data) {
            // ✨ NUEVO: Guardar en cache
            setCachedVehicles(result.data.data.vehicles);

            // Mapear UserVehicle[] a VehicleData[]
            const vehiclesData = result.data.data.vehicles.map(mapUserVehicleToVehicleData);

            // Actualizar Redux
            setVehicles(vehiclesData);

            // Actualizar estado de paginación
            if (result.data.data.pagination) {
              setPagination({
                currentPage: result.data.data.pagination.page,
                hasNext: result.data.data.pagination.hasNext,
                isLoadingMore: false,
              });
            }

            loadedRef.current = true;
          } else {
            const errorMessage = result.error ?? 'Error al cargar los vehículos';
            setError(errorMessage);

            // Loggear error cuando result.success es false
            logAuthError(
              { message: errorMessage, statusCode: result.statusCode },
              {
                component: 'useUserVehicles',
                action: 'fetchVehicles',
                endpoint: '/vehicles/me',
                method: 'GET',
                page: '1',
                limit: '4',
              }
            );
          }
        } catch (e: any) {
          const errorMessage = e?.message ?? 'Error al cargar los vehículos';
          setError(errorMessage);

          // Loggear error en catch
          logAuthError(e, {
            component: 'useUserVehicles',
            action: 'fetchVehicles',
            endpoint: '/vehicles/me',
            method: 'GET',
            page: '1',
            limit: '4',
          });
        } finally {
          fetchingRef.current = false;
          fetchingVehiclesPromiseRef.current = null;
        }
      });
    })();

    // Guardar promesa inmediatamente para deduplicación
    fetchingVehiclesPromiseRef.current = fetchPromise;
    return fetchPromise;
  }, [isAuthenticated, isGuestMode, setVehicles]);

  /**
   * Carga más vehículos (siguiente página) para infinite scroll
   *
   * @returns Promise que resuelve cuando la carga se completa
   */
  const loadMoreVehicles = useCallback(async () => {
    // No cargar si es modo invitado, no está autenticado, o no hay más páginas
    if (isGuestMode || !isAuthenticated || !pagination.hasNext || pagination.isLoadingMore) {
      return;
    }

    // Evitar múltiples llamadas simultáneas
    if (fetchingRef.current) {
      return;
    }

    const nextPage = pagination.currentPage + 1;

    fetchingRef.current = true;
    setPagination((prev) => ({ ...prev, isLoadingMore: true }));
    setError(null);

    startTransition(async () => {
      try {
        const result = await getUserVehiclesAction({ page: nextPage, limit: 4 });

        if (result.success && result.data) {
          // Mapear UserVehicle[] a VehicleData[]
          const vehiclesData = result.data.data.vehicles.map(mapUserVehicleToVehicleData);

          // Agregar a Redux (no reemplazar)
          appendVehicles(vehiclesData);

          // ✅ MEJORADO: Validar cache antes de combinar
          // getCachedVehicles() ya valida expiración, solo verificar si existe
          const cachedVehicles = getCachedVehicles();
          if (cachedVehicles) {
            // Cache válido, combinar con los nuevos vehículos
            const allVehicles = [...cachedVehicles, ...result.data.data.vehicles];
            // Eliminar duplicados por ID
            const uniqueVehicles = Array.from(new Map(allVehicles.map((v) => [v.id, v])).values());
            setCachedVehicles(uniqueVehicles);
          } else {
            // Cache expirado o no existe
            // ✅ IMPORTANTE: Solo guardar los nuevos vehículos
            // Nota: No podemos combinar con vehículos de Redux porque:
            // - Redux tiene VehicleData[] (formato transformado para UI)
            // - Cache necesita UserVehicle[] (formato original de API)
            // - La transformación es unidireccional (UserVehicle → VehicleData)
            //
            // Esto es correcto porque:
            // - El cache expiró (datos obsoletos), es mejor no guardarlos
            // - Redux mantiene los vehículos anteriores en memoria durante la sesión
            // - Si el usuario recarga, fetchVehicles cargará desde la API la primera página
            // - La paginación se mantiene correcta porque se actualiza desde la respuesta de la API
            setCachedVehicles(result.data.data.vehicles);
          }

          // Actualizar estado de paginación
          if (result.data.data.pagination) {
            setPagination({
              currentPage: result.data.data.pagination.page,
              hasNext: result.data.data.pagination.hasNext,
              isLoadingMore: false,
            });
          }
        } else {
          const errorMessage = result.error ?? 'Error al cargar más vehículos';
          setError(errorMessage);
          setPagination((prev) => ({ ...prev, isLoadingMore: false }));

          // Loggear error cuando result.success es false
          logAuthError(
            { message: errorMessage, statusCode: result.statusCode },
            {
              component: 'useUserVehicles',
              action: 'loadMoreVehicles',
              endpoint: '/vehicles/me',
              method: 'GET',
              page: nextPage.toString(),
              limit: '4',
            }
          );
        }
      } catch (e: any) {
        const errorMessage = e?.message ?? 'Error al cargar más vehículos';
        setError(errorMessage);
        setPagination((prev) => ({ ...prev, isLoadingMore: false }));

        // Loggear error en catch
        logAuthError(e, {
          component: 'useUserVehicles',
          action: 'loadMoreVehicles',
          endpoint: '/vehicles/me',
          method: 'GET',
          page: nextPage.toString(),
          limit: '4',
        });
      } finally {
        fetchingRef.current = false;
      }
    });
  }, [isAuthenticated, isGuestMode, appendVehicles, pagination, vehicles]);

  /**
   * Recarga los vehículos del usuario (fuerza recarga desde API, ignorando cache)
   */
  const refetch = useCallback(async () => {
    loadedRef.current = false;
    setPagination({
      currentPage: 1,
      hasNext: false,
      isLoadingMore: false,
    });
    // Limpiar cache para forzar recarga desde API
    const { clearVehiclesCache } = await import('@/utils/entitiesCache');
    clearVehiclesCache();
    await fetchVehicles();
  }, [fetchVehicles]);

  return {
    loading: isPending,
    error,
    fetchVehicles,
    loadMoreVehicles,
    refetch,
    pagination,
  };
};
