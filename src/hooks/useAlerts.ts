'use client';

import { useCallback, useState, useEffect, useRef, useTransition } from 'react';
import {
  AlertTime,
  AlertConfiguration,
  CreateAlertConfigurationInput,
  UpdateAlertConfigurationInput,
  UpdateBulkAlertConfigurationInput,
  UserAlertTypesStatus,
} from '@/core/entities/alert.entity';
import { getAlertTimesAction } from '@/actions/alerts/get-alert-times.action';
import { getUserAlertTimeAction } from '@/actions/alerts/get-user-alert-time.action';
import { getUserAlertTypesStatusAction } from '@/actions/alerts/get-user-alert-types-status.action';
import { createAlertConfigurationAction } from '@/actions/alerts/create-alert-configuration.action';
import { updateBulkAlertConfigurationAction } from '@/actions/alerts/update-bulk-alert-configuration.action';
import { deleteBulkAlertConfigurationAction } from '@/actions/alerts/delete-bulk-alert-configuration.action';
import { CreateAlertConfigurationResult } from '@/core/use-cases/alerts/create-alert-configuration.use-case';
import { UpdateBulkAlertConfigurationResult } from '@/core/use-cases/alerts/update-bulk-alert-configuration.use-case';
import { DeleteBulkAlertConfigurationResult } from '@/core/use-cases/alerts/delete-bulk-alert-configuration.use-case';
import {
  getCachedUserAlertTime,
  setCachedUserAlertTime,
  getCachedUserAlertTypesStatus,
  setCachedUserAlertTypesStatus,
  clearAllAlertsCache,
} from '@/utils/alertsCache';

// Singleton a nivel de módulo para cachear la promesa de alertTimes
// Esto previene múltiples llamadas incluso si el hook se re-monta
let globalAlertTimesPromise: Promise<AlertTime[]> | null = null;
let globalAlertTimesCache: AlertTime[] | null = null;

// Singleton a nivel de módulo para cachear las promesas de userAlertTime y userAlertTypesStatus
// Esto previene múltiples llamadas incluso si el hook se re-monta
interface UserAlertData {
  alertTime: AlertTime | null;
  typesStatus: UserAlertTypesStatus | null;
}
let globalUserAlertPromise: Promise<UserAlertData> | null = null;
let globalUserAlertCache: UserAlertData | null = null;

export const useAlerts = () => {
  const [alertTimes, setAlertTimes] = useState<AlertTime[]>([]);
  const [userAlertTime, setUserAlertTime] = useState<AlertTime | null>(null);
  const [userAlertTypesStatus, setUserAlertTypesStatus] = useState<UserAlertTypesStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  // Refs para asegurar que solo se llamen una vez
  const alertTimesFetched = useRef(false);
  const userAlertTimeFetched = useRef(false);

  /**
   * Crea una promesa para obtener los tiempos de alerta activos
   */
  const createAlertTimesPromise = async (): Promise<AlertTime[]> => {
    const result = await getAlertTimesAction();
    if (result.success && result.data) {
      // Filtrar solo las opciones activas
      const activeTimes = result.data.filter((time) => time.isActive);
      // Cachear globalmente
      globalAlertTimesCache = activeTimes;
      // Limpiar la promesa después de completar
      globalAlertTimesPromise = null;
      return activeTimes;
    }
    globalAlertTimesPromise = null;
    throw new Error(result.error ?? 'Error al cargar opciones de alerta');
  };

  /**
   * Maneja la carga de tiempos de alerta desde una promesa existente
   */
  const handleExistingPromise = async (promise: Promise<AlertTime[]>): Promise<void> => {
    try {
      const activeTimes = await promise;
      setAlertTimes(activeTimes);
    } catch (e: any) {
      setError(e?.message ?? 'Error al cargar opciones de alerta');
    } finally {
      setLoading(false);
    }
  };

  /**
   * Crea y ejecuta una nueva promesa para obtener tiempos de alerta
   */
  const createAndExecutePromise = async (): Promise<void> => {
    setLoading(true);
    setError(null);

    const promise = createAlertTimesPromise();
    globalAlertTimesPromise = promise;

    try {
      const activeTimes = await promise;
      setAlertTimes(activeTimes);
    } catch (e: any) {
      setError(e?.message ?? 'Error al cargar opciones de alerta');
    } finally {
      setLoading(false);
    }
  };

  /**
   * Carga las opciones de tiempo de alerta disponibles
   * Solo se ejecuta una vez al montar
   * Usa singleton a nivel de módulo para evitar múltiples llamadas
   */
  useEffect(() => {
    // Si ya hay cache global, usarlo inmediatamente
    if (globalAlertTimesCache) {
      setAlertTimes(globalAlertTimesCache);
      return;
    }

    if (alertTimesFetched.current) {
      // Si hay una promesa en curso, esperarla
      if (globalAlertTimesPromise) {
        globalAlertTimesPromise
          .then((activeTimes) => {
            setAlertTimes(activeTimes);
          })
          .catch((e: any) => {
            setError(e?.message ?? 'Error al cargar opciones de alerta');
          });
      }
      return;
    }

    alertTimesFetched.current = true;

    const fetchData = async () => {
      // Si ya hay una promesa en curso, reutilizarla
      if (globalAlertTimesPromise) {
        await handleExistingPromise(globalAlertTimesPromise);
        return;
      }

      await createAndExecutePromise();
    };

    fetchData();
  }, []); // Solo se ejecuta una vez

  /**
   * Carga el alert time y el estado de tipos de alertas del usuario autenticado
   * Solo se ejecuta una vez al montar
   * Usa singleton a nivel de módulo para evitar múltiples llamadas
   */
  useEffect(() => {
    // Intentar cargar desde cache primero (carga inmediata)
    const cachedAlertTime = getCachedUserAlertTime();
    const cachedTypesStatus = getCachedUserAlertTypesStatus();

    if (cachedAlertTime !== null || cachedTypesStatus !== null) {
      // Si hay cache válido, usarlo inmediatamente
      if (cachedAlertTime !== null) {
        setUserAlertTime(cachedAlertTime);
      }
      if (cachedTypesStatus !== null) {
        setUserAlertTypesStatus(cachedTypesStatus);
      }
    }

    // Si ya hay cache global en memoria, usarlo
    if (globalUserAlertCache) {
      setUserAlertTime(globalUserAlertCache.alertTime);
      setUserAlertTypesStatus(globalUserAlertCache.typesStatus);
      return;
    }

    if (userAlertTimeFetched.current) {
      // Si hay una promesa en curso, esperarla
      if (globalUserAlertPromise) {
        globalUserAlertPromise
          .then((data) => {
            setUserAlertTime(data.alertTime);
            setUserAlertTypesStatus(data.typesStatus);
          })
          .catch((e: any) => {
            setError(e?.message ?? 'Error al cargar alert time del usuario');
            setUserAlertTime(null);
            setUserAlertTypesStatus(null);
          });
      }
      return;
    }
    userAlertTimeFetched.current = true;

    const fetchData = async () => {
      // Si ya hay una promesa en curso, reutilizarla
      if (globalUserAlertPromise) {
        try {
          const data = await globalUserAlertPromise;
          setUserAlertTime(data.alertTime);
          setUserAlertTypesStatus(data.typesStatus);
        } catch (e: any) {
          setError(e?.message ?? 'Error al cargar alert time del usuario');
          setUserAlertTime(null);
          setUserAlertTypesStatus(null);
        } finally {
          setLoading(false);
        }
        return;
      }

      setLoading(true);
      setError(null);

      // Crear nueva promesa y cachearla globalmente
      const promise = (async (): Promise<UserAlertData> => {
        try {
          // Hacer dos llamadas separadas a Server Actions
          const [alertTimeResult, typesStatusResult] = await Promise.all([
            getUserAlertTimeAction(),
            getUserAlertTypesStatusAction(),
          ]);

          const alertTime = alertTimeResult.success ? alertTimeResult.data ?? null : null;
          const typesStatus = typesStatusResult.success && typesStatusResult.data ? typesStatusResult.data : null;

          const data: UserAlertData = {
            alertTime,
            typesStatus,
          };

          // Guardar en cache de localStorage
          if (alertTime !== null || alertTimeResult.success) {
            setCachedUserAlertTime(alertTime);
          }
          if (typesStatus !== null || (typesStatusResult.success && typesStatusResult.data)) {
            setCachedUserAlertTypesStatus(typesStatus);
          }

          // Cachear globalmente en memoria
          globalUserAlertCache = data;
          // Limpiar la promesa después de completar
          globalUserAlertPromise = null;

          if (!alertTimeResult.success && !typesStatusResult.success) {
            throw new Error(
              alertTimeResult.error ?? typesStatusResult.error ?? 'Error al cargar alert time del usuario'
            );
          }

          return data;
        } catch (e: any) {
          globalUserAlertPromise = null;
          // Limpiar cache en caso de error
          clearAllAlertsCache();
          throw e;
        }
      })();

      globalUserAlertPromise = promise;

      try {
        const data = await promise;
        setUserAlertTime(data.alertTime);
        setUserAlertTypesStatus(data.typesStatus);
      } catch (e: any) {
        setError(e?.message ?? 'Error al cargar alert time del usuario');
        setUserAlertTime(null);
        setUserAlertTypesStatus(null);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []); // Solo se ejecuta una vez

  /**
   * Función para recargar las opciones de tiempo de alerta (si es necesario)
   * Limpia el cache global para forzar una nueva llamada
   */
  const fetchAlertTimes = useCallback(async () => {
    // Limpiar cache global para forzar nueva llamada
    globalAlertTimesPromise = null;
    globalAlertTimesCache = null;

    setLoading(true);
    setError(null);
    try {
      const result = await getAlertTimesAction();
      if (result.success && result.data) {
        const activeTimes = result.data.filter((time) => time.isActive);
        // Actualizar cache global
        globalAlertTimesCache = activeTimes;
        setAlertTimes(activeTimes);
      } else {
        setError(result.error ?? 'Error al cargar opciones de alerta');
      }
    } catch (e: any) {
      setError(e?.message ?? 'Error al cargar opciones de alerta');
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Crea una nueva configuración de alerta (individual o masiva)
   * Invalida el cache después de crear exitosamente
   */
  const createConfiguration = useCallback(
    async (input: CreateAlertConfigurationInput): Promise<CreateAlertConfigurationResult> => {
      return new Promise((resolve, reject) => {
        startTransition(async () => {
          setError(null);
          try {
            const result = await createAlertConfigurationAction(input);
            if (!result.success || !result.data) {
              const errorMessage = result.error ?? 'Error al crear configuración de alerta';
              setError(errorMessage);
              reject(new Error(errorMessage));
              return;
            }
            // Invalidar cache después de crear exitosamente
            clearAllAlertsCache();
            globalUserAlertCache = null;
            globalUserAlertPromise = null;
            resolve(result.data);
          } catch (e: any) {
            const errorMessage = e?.message ?? 'Error al crear configuración de alerta';
            setError(errorMessage);
            reject(e instanceof Error ? e : new Error(errorMessage));
          }
        });
      });
    },
    [startTransition]
  );

  /**
   * Actualiza una configuración de alerta existente
   * NOTA: Esta función requiere un Server Action para funcionar correctamente
   */
  const updateConfiguration = useCallback(
    async (id: string, input: UpdateAlertConfigurationInput): Promise<AlertConfiguration> => {
      setLoading(true);
      setError(null);
      try {
        throw new Error('updateConfiguration no está disponible aún con Server Actions');
      } catch (e: any) {
        setError(e?.message ?? 'Error al actualizar configuración de alerta');
        throw e;
      } finally {
        setLoading(false);
      }
    },
    []
  );

  /**
   * Elimina una configuración de alerta (individual)
   * NOTA: Esta función requiere un Server Action para funcionar correctamente
   */
  const deleteConfiguration = useCallback(async (id: string): Promise<boolean> => {
    setLoading(true);
    setError(null);
    try {
      throw new Error('deleteConfiguration no está disponible aún con Server Actions');
    } catch (e: any) {
      setError(e?.message ?? 'Error al eliminar configuración de alerta');
      throw e;
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Elimina masivamente todas las configuraciones de alerta de un tipo específico
   * Invalida el cache después de eliminar exitosamente
   */
  const deleteBulkConfiguration = useCallback(
    async (type: 'vehicles' | 'immovables'): Promise<DeleteBulkAlertConfigurationResult> => {
      return new Promise((resolve, reject) => {
        startTransition(async () => {
          setError(null);
          try {
            const result = await deleteBulkAlertConfigurationAction(type);
            if (!result.success || !result.data) {
              const errorMessage = result.error ?? 'Error al eliminar configuraciones de alerta';
              setError(errorMessage);
              reject(new Error(errorMessage));
              return;
            }
            // Si se eliminan exitosamente, limpiar el userAlertTime y el cache
            if (result.data.count > 0) {
              setUserAlertTime(null);
              clearAllAlertsCache();
              globalUserAlertCache = null;
              globalUserAlertPromise = null;
            }
            resolve(result.data);
          } catch (e: any) {
            const errorMessage = e?.message ?? 'Error al eliminar configuraciones de alerta';
            setError(errorMessage);
            reject(e instanceof Error ? e : new Error(errorMessage));
          }
        });
      });
    },
    [startTransition]
  );

  /**
   * Actualiza masivamente todas las configuraciones de alerta de un tipo específico
   * Invalida el cache después de actualizar exitosamente
   */
  const updateBulkConfiguration = useCallback(
    async (input: UpdateBulkAlertConfigurationInput): Promise<UpdateBulkAlertConfigurationResult> => {
      return new Promise((resolve, reject) => {
        startTransition(async () => {
          setError(null);
          try {
            const result = await updateBulkAlertConfigurationAction(input);
            if (!result.success || !result.data) {
              const errorMessage = result.error ?? 'Error al actualizar configuraciones de alerta';
              setError(errorMessage);
              reject(new Error(errorMessage));
              return;
            }
            // Invalidar cache después de actualizar exitosamente
            clearAllAlertsCache();
            globalUserAlertCache = null;
            globalUserAlertPromise = null;
            resolve(result.data);
          } catch (e: any) {
            const errorMessage = e?.message ?? 'Error al actualizar configuraciones de alerta';
            setError(errorMessage);
            reject(e instanceof Error ? e : new Error(errorMessage));
          }
        });
      });
    },
    [startTransition]
  );

  /**
   * Función para recargar el alert time y el estado de tipos del usuario (si es necesario)
   * Limpia el cache global para forzar una nueva llamada
   * Actualiza el cache después de obtener los datos
   */
  const fetchUserAlertTime = useCallback(async () => {
    // Limpiar cache global para forzar nueva llamada
    globalUserAlertPromise = null;
    globalUserAlertCache = null;

    setLoading(true);
    setError(null);
    try {
      const [alertTimeResult, typesStatusResult] = await Promise.all([
        getUserAlertTimeAction(),
        getUserAlertTypesStatusAction(),
      ]);

      const alertTime = alertTimeResult.success ? alertTimeResult.data ?? null : null;
      const typesStatus = typesStatusResult.success && typesStatusResult.data ? typesStatusResult.data : null;

      setUserAlertTime(alertTime);
      setUserAlertTypesStatus(typesStatus);

      // Guardar en cache de localStorage
      if (alertTime !== null || alertTimeResult.success) {
        setCachedUserAlertTime(alertTime);
      }
      if (typesStatus !== null || (typesStatusResult.success && typesStatusResult.data)) {
        setCachedUserAlertTypesStatus(typesStatus);
      }

      // Actualizar cache global en memoria
      globalUserAlertCache = {
        alertTime,
        typesStatus,
      };

      if (!alertTimeResult.success && !typesStatusResult.success) {
        setError(alertTimeResult.error ?? typesStatusResult.error ?? 'Error al cargar alert time del usuario');
        setUserAlertTime(null);
        setUserAlertTypesStatus(null);
        // Limpiar cache en caso de error
        clearAllAlertsCache();
        return null;
      }

      return alertTime;
    } catch (e: any) {
      setError(e?.message ?? 'Error al cargar alert time del usuario');
      setUserAlertTime(null);
      setUserAlertTypesStatus(null);
      // Limpiar cache en caso de error
      clearAllAlertsCache();
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const isLoading = (loading ?? false) || (isPending ?? false);

  return {
    alertTimes,
    userAlertTime,
    userAlertTypesStatus,
    loading: isLoading,
    error,
    fetchAlertTimes,
    fetchUserAlertTime,
    createConfiguration,
    updateConfiguration,
    updateBulkConfiguration,
    deleteConfiguration,
    deleteBulkConfiguration,
  };
};
