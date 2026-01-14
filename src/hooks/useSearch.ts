/**
 * Custom Hook for Vehicle Tax Validity Search
 *
 * This hook provides functionality for searching vehicle tax validity information
 * by plate number or DNI. It coordinates between the presentation layer and the
 * core business logic to retrieve and process validity data.
 *
 * @module Hooks
 * @author Luis Miguel Avendaño
 * @since 1.0.0
 */

import { searchTransitDebtAction } from "@/actions/transit/search-transit-debt.action";
import { useEffect, useRef, useCallback } from "react";

// Tipo para las tareas en la cola
interface RequestTask {
  plateOrDni: string;
  token: string;
  idClient: string;
  idParametro: number;
  requestId: string;
  resolve: (value: unknown) => void;
  reject: (error: unknown) => void;
  abortController: AbortController;
  isTranMunicipal: boolean;
  municipio?: string;
}

/**
 * Hook for searching vehicle tax validity information
 *
 * @returns Object containing the fetchValidities function
 *
 * @example
 * ```typescript
 * const { fetchValidities } = useSearch();
 *
 * const result = await fetchValidities(
 *   "ABC123",
 *   "bearer-token",
 *   "client123",
 *   1,
 *   { isTranMunicipal: true, municipio: "bucaramanga" }
 * );
 * ```
 */
export const useSearch = () => {
  const isMountedRef = useRef<boolean>(true);
  
  // Cola de peticiones pendientes
  const queueRef = useRef<RequestTask[]>([]);
  
  // Mapa de peticiones activas (requestId -> RequestTask)
  const activeRequestsRef = useRef<Map<string, RequestTask>>(new Map());
  
  // Mapa de promesas pendientes para deduplicación (requestId -> Promise)
  const pendingPromisesRef = useRef<Map<string, Promise<unknown>>>(new Map());
  
  // Contador de peticiones activas
  const activeCountRef = useRef<number>(0);
  
  // Máximo de workers (peticiones simultáneas)
  const MAX_WORKERS = 2;
  
  // Ref para mantener referencia estable a processQueue
  const processQueueRef = useRef<((taskFromQueue?: RequestTask) => void) | null>(null);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      // Cancelar todas las peticiones activas al desmontar
      activeRequestsRef.current.forEach((task) => {
        if (!task.abortController.signal.aborted) {
          task.abortController.abort();
        }
      });
      activeRequestsRef.current.clear();
      queueRef.current = [];
      pendingPromisesRef.current.clear();
    };
  }, []);

  /**
   * Procesa la cola de peticiones con límite de workers
   */
  const processQueue = useCallback((taskFromQueue?: RequestTask) => {
    while (
      (taskFromQueue || queueRef.current.length > 0) &&
      activeCountRef.current < MAX_WORKERS
    ) {
      const task = taskFromQueue ?? queueRef.current.shift();
      taskFromQueue = undefined;
      if (!task) {
        break;
      }

      if (!isMountedRef.current) {
        task.reject(new Error("Componente desmontado"));
        continue;
      }

      if (task.abortController.signal.aborted) {
        task.reject(new Error("Petición cancelada antes de iniciar"));
        continue;
      }

      activeCountRef.current += 1;
      activeRequestsRef.current.set(task.requestId, task);

      const requestPromise = (async () => {
        if (task.isTranMunicipal && task.municipio) {
          const result = await searchTransitDebtAction({
            plate: task.plateOrDni,
            municipio: task.municipio,
          });

          if (result.success && result.data) {
            task.resolve(result.data);
            return result.data;
          }

          const error = new Error(
            result.error ?? "Error al consultar deuda de tránsito"
          );
          task.reject(error);
          throw error;
        }

        const disabledError = new Error(
          "SCI search deshabilitada en useSearch (solo Tránsito soportado)"
        );
        task.reject(disabledError);
        throw disabledError;
      })()
        .catch((error) => {
          task.reject(error);
          throw error;
        })
        .finally(() => {
          activeRequestsRef.current.delete(task.requestId);
          pendingPromisesRef.current.delete(task.requestId);
          activeCountRef.current -= 1;

          const nextTask = queueRef.current.shift();
          if (nextTask && activeCountRef.current < MAX_WORKERS && isMountedRef.current) {
            const processQueueFn = processQueueRef.current;
            if (processQueueFn) {
              setTimeout(() => {
                if (isMountedRef.current) {
                  processQueueFn(nextTask);
                }
              }, 0);
            }
          }
        });

      pendingPromisesRef.current.set(task.requestId, requestPromise);
    }
  }, []);

  // Actualizar el ref cada vez que processQueue cambie
  useEffect(() => {
    processQueueRef.current = processQueue;
  }, [processQueue]);

  /**
   * Fetches vehicle tax validity information
   *
   * @param plateOrDni - Vehicle license plate number or DNI to search for
   * @param token - Authentication token for API access
   * @param idClient - Client identifier for the API request
   * @param idParametro - Parameter identifier for the specific API endpoint
   * @param options - Additional options (isTranMunicipal, municipio)
   * @returns Promise that resolves to validity data
   */
  const fetchValidities = useCallback(
    async (
      plateOrDni: string,
      token: string,
      idClient: string,
      idParametro: number,
      options?: { isTranMunicipal?: boolean; municipio?: string }
    ) => {
      const isTranMunicipal = options?.isTranMunicipal ?? false;
      const municipio = options?.municipio;

      const requestId = plateOrDni.toUpperCase().trim();

      const existingPromise = pendingPromisesRef.current.get(requestId);
      if (existingPromise) {
        return existingPromise;
      }

      if (!isMountedRef.current) {
        throw new Error("Componente desmontado");
      }

      const promise = new Promise<unknown>((resolve, reject) => {
        const abortController = new AbortController();

        const task: RequestTask = {
          plateOrDni,
          token,
          idClient,
          idParametro,
          requestId,
          resolve,
          reject,
          abortController,
          isTranMunicipal,
          municipio,
        };

        queueRef.current.push(task);

        const processQueueFn = processQueueRef.current;
        if (processQueueFn) {
          setTimeout(() => {
            if (isMountedRef.current) {
              processQueueFn(task);
            }
          }, 0);
        }
      });

      pendingPromisesRef.current.set(requestId, promise);
      return promise;
    },
    []
  );

  return { fetchValidities };
};

