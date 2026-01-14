'use client';

import { useCallback, useState, useMemo, useRef, useEffect, useTransition } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { RootState } from '@/store/store';
import { setImmovables, removeImmovable } from '@/store/properties/propertiesSlice';
import { selectImmovables } from '@/store/properties/propertiesSlice.selectors';
import {
  Immovable,
  ImmovableCreateInput,
  ImmovableUpdateInput,
  Reminder,
  UpdateReminderDueDateInput,
  immovableWithRemindersToDTO,
} from '@/core/entities/immovable.entity';
import { listImmovablesAction } from '@/actions/immovables/list-immovables.action';
import { createImmovableAction } from '@/actions/immovables/create-immovable.action';
import { updateImmovableAction } from '@/actions/immovables/update-immovable.action';
import { deleteImmovableAction } from '@/actions/immovables/delete-immovable.action';
import { updateReminderDueDateAction } from '@/actions/immovables/update-reminder-due-date.action';
import { getCachedImmovables, setCachedImmovables, removeImmovableFromCache } from '@/utils/entitiesCache';

export const useImmovables = () => {
  const dispatch = useDispatch();
  // Usar selector memoizado para obtener entidades con Date objects
  const items = useSelector(selectImmovables);
  // También necesitamos el estado raw (DTOs) para comparaciones de longitud
  const itemsLength = useSelector((state: RootState) => state.properties.items.length);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  // Ref para asegurar que solo se llame una vez en el montaje inicial
  const fetchedRef = useRef(false);
  const initializedFromCacheRef = useRef(false);
  // Ref para evitar múltiples llamadas simultáneas a fetch()
  const fetchingRef = useRef(false);
  // Ref para trackear la promesa de la llamada en curso (para reutilizar si hay múltiples llamadas)
  const fetchingPromiseRef = useRef<Promise<void> | null>(null);

  // Inicializar Redux con cache al montar si está disponible y Redux está vacío
  useEffect(() => {
    if (!initializedFromCacheRef.current && itemsLength === 0) {
      const cachedImmovables = getCachedImmovables();
      // ⚠️ IMPORTANTE:
      // Considerar también el caso de array vacío como "estado conocido" para NO
      // volver a llamar a la API en cada montaje cuando el usuario no tiene inmuebles.
      if (cachedImmovables !== null) {
        dispatch(setImmovables(cachedImmovables));
        initializedFromCacheRef.current = true;
      }
    }
  }, [dispatch, itemsLength]);

  /**
   * Maneja la carga de inmuebles desde la API
   */
  const handleApiFetch = useCallback(
    (resolve: () => void) => {
      startTransition(async () => {
        try {
          const result = await listImmovablesAction();

          if (result.success && result.data) {
            // Convertir entidades a DTOs para cache y Redux
            const dtos = result.data.map(immovableWithRemindersToDTO);
            setCachedImmovables(dtos);
            dispatch(setImmovables(dtos));
          } else {
            fetchedRef.current = false; // Permitir reintento en caso de error
            setError(result.error ?? 'Error loading immovables');
          }
        } catch (e: unknown) {
          fetchedRef.current = false; // Permitir reintento en caso de error
          const errorMessage = e instanceof Error ? e.message : 'Error loading immovables';
          setError(errorMessage);
        } finally {
          fetchingRef.current = false; // Resetear flag al finalizar (éxito o error)
          fetchingPromiseRef.current = null; // Limpiar promesa
          resolve(); // Resolver la promesa
        }
      });
    },
    [dispatch, startTransition]
  );

  /**
   * Ejecuta la lógica de fetch dentro de un bloque async
   */
  const executeFetchLogic = useCallback(
    (resolve: () => void) => {
      setError(null);

      // ✨ Si Redux ya tiene datos, no hacer fetch (ya están cargados)
      if (itemsLength > 0) {
        fetchingRef.current = false;
        fetchingPromiseRef.current = null;
        resolve();
        return;
      }

      fetchedRef.current = true;

      // Si hay cache (incluyendo array vacío) y Redux está vacío, usarlo y NO llamar API
      const cachedImmovables = getCachedImmovables();
      if (cachedImmovables !== null) {
        dispatch(setImmovables(cachedImmovables));
        fetchingRef.current = false;
        fetchingPromiseRef.current = null;
        resolve();
        // ✨ NO hacer fetch en segundo plano si ya hay cache (aunque sea vacío)
        // Esto evita llamadas repetidas cuando el usuario no tiene inmuebles.
        return;
      }

      // Hacer llamada a Server Action para obtener datos actualizados
      handleApiFetch(resolve);
    },
    [dispatch, itemsLength, handleApiFetch]
  );

  // Memoizar la función fetch usando useMemo para que sea estable
  const fetch = useMemo(() => {
    return async () => {
      // ✅ CRÍTICO: Verificar promesa PRIMERO, antes de cualquier otra lógica
      // Esto previene race conditions cuando hay múltiples llamadas síncronas
      // Si ya hay una promesa en curso, reutilizarla inmediatamente
      if (fetchingPromiseRef.current) {
        return fetchingPromiseRef.current;
      }

      // ✅ CRÍTICO: Verificar flag después de verificar promesa
      // Si el flag está activo pero no hay promesa, algo está mal, pero aún así cancelar
      if (fetchingRef.current) {
        return;
      }

      // ✅ CRÍTICO: Crear la promesa y establecer refs INMEDIATAMENTE
      // Esto asegura que si hay una segunda llamada síncrona, encontrará esta promesa
      // y el flag ya estará establecido
      fetchingRef.current = true;

      // ✅ CRÍTICO: Crear la promesa primero y asignarla al ref inmediatamente
      // para evitar problemas de temporal dead zone (TDZ)
      let resolvePromise: (() => void) | null = null;
      const fetchPromise = new Promise<void>((resolve) => {
        resolvePromise = resolve;
      });

      // Guardar la promesa en el ref INMEDIATAMENTE después de crearla
      fetchingPromiseRef.current = fetchPromise;

      // Ejecutar la lógica dentro de un bloque inmediato
      (async () => {
        const resolve = resolvePromise!;
        executeFetchLogic(resolve);
      })();

      return fetchPromise;
    };
  }, [executeFetchLogic]);

  const create = useCallback(
    async (input: ImmovableCreateInput): Promise<Immovable> => {
      setError(null);
      return new Promise((resolve, reject) => {
        startTransition(async () => {
          try {
            const result = await createImmovableAction(input);

            if (result.success && result.data) {
              // Recargar la lista completa después de crear para obtener reminders
              const listResult = await listImmovablesAction();

              if (listResult.success && listResult.data) {
                // Convertir entidades a DTOs para cache y Redux
                const dtos = listResult.data.map(immovableWithRemindersToDTO);
                setCachedImmovables(dtos);
                dispatch(setImmovables(dtos));
              }

              resolve(result.data);
            } else {
              const errorMessage = result.error ?? 'Error creating immovable';
              setError(errorMessage);
              reject(new Error(errorMessage));
            }
          } catch (e: unknown) {
            const errorMessage = e instanceof Error ? e.message : 'Error creating immovable';
            setError(errorMessage);
            reject(e instanceof Error ? e : new Error(errorMessage));
          }
        });
      });
    },
    [dispatch, startTransition]
  );

  const updateReminderDueDateHandler = useCallback(
    async (input: UpdateReminderDueDateInput): Promise<Reminder> => {
      setError(null);
      return new Promise((resolve, reject) => {
        startTransition(async () => {
          try {
            const result = await updateReminderDueDateAction(input);

            if (result.success && result.data) {
              // Recargar la lista completa después de actualizar para obtener reminders actualizados
              const listResult = await listImmovablesAction();

              if (listResult.success && listResult.data) {
                // Convertir entidades a DTOs para cache y Redux
                const dtos = listResult.data.map(immovableWithRemindersToDTO);
                setCachedImmovables(dtos);
                dispatch(setImmovables(dtos));
              }

              resolve(result.data);
            } else {
              const errorMessage = result.error ?? 'Error updating reminder due date';
              setError(errorMessage);
              reject(new Error(errorMessage));
            }
          } catch (e: unknown) {
            const errorMessage = e instanceof Error ? e.message : 'Error updating reminder due date';
            setError(errorMessage);
            reject(e instanceof Error ? e : new Error(errorMessage));
          }
        });
      });
    },
    [dispatch, startTransition]
  );

  const update = useCallback(
    async (id: string, input: ImmovableUpdateInput): Promise<Immovable> => {
      setError(null);
      return new Promise((resolve, reject) => {
        startTransition(async () => {
          try {
            const result = await updateImmovableAction(id, input);

            if (result.success && result.data) {
              // Recargar la lista completa después de actualizar para obtener reminders actualizados
              const listResult = await listImmovablesAction();

              if (listResult.success && listResult.data) {
                // Convertir entidades a DTOs para cache y Redux
                const dtos = listResult.data.map(immovableWithRemindersToDTO);
                setCachedImmovables(dtos);
                dispatch(setImmovables(dtos));
              }

              resolve(result.data);
            } else {
              const errorMessage = result.error ?? 'Error updating immovable';
              setError(errorMessage);
              reject(new Error(errorMessage));
            }
          } catch (e: unknown) {
            const errorMessage = e instanceof Error ? e.message : 'Error updating immovable';
            setError(errorMessage);
            reject(e instanceof Error ? e : new Error(errorMessage));
          }
        });
      });
    },
    [dispatch, startTransition]
  );

  const remove = useCallback(
    async (id: string): Promise<boolean> => {
      setError(null);
      return new Promise((resolve, reject) => {
        startTransition(async () => {
          try {
            const result = await deleteImmovableAction(id);

            if (result.success) {
              // Actualizar cache removiendo el inmueble
              removeImmovableFromCache(id);

              // Remover de Redux
              dispatch(removeImmovable(id));

              resolve(true);
            } else {
              const errorMessage = result.error ?? 'Error deleting immovable';
              setError(errorMessage);
              reject(new Error(errorMessage));
            }
          } catch (e: unknown) {
            const errorMessage = e instanceof Error ? e.message : 'Error deleting immovable';
            setError(errorMessage);
            reject(e instanceof Error ? e : new Error(errorMessage));
          }
        });
      });
    },
    [dispatch, startTransition]
  );

  return {
    items,
    loading: isPending,
    error,
    fetch,
    create,
    update,
    remove,
    updateReminderDueDate: updateReminderDueDateHandler,
  };
};
