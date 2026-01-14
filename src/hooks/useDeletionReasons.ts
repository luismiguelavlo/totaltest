'use client';

import { useCallback, useState, useEffect, useRef, useTransition } from 'react';
import { DeletionReason, DeleteAccountInput } from '@/core/entities/auth.entity';
import { getDeletionReasonsUseCase } from '@/core/use-cases/auth/get-deletion-reasons.use-case';
import { deleteAccountUseCase } from '@/core/use-cases/auth/delete-account.use-case';
import { totalBackendFetcher } from '@/config/total_backend.adapter';

// ✅ Refs compartidos a nivel de módulo para evitar llamadas duplicadas
const reasonsLoadedRef = { current: false };
const fetchingReasonsRef = { current: false };
// ✅ Ref compartido para almacenar las razones cargadas (solución al problema de instancias múltiples)
const sharedReasonsRef = { current: [] as DeletionReason[] };

/**
 * Hook para gestionar las razones de eliminación de cuenta.
 *
 * Proporciona funcionalidad para obtener las razones activas disponibles
 * que el usuario puede seleccionar cuando desea eliminar su cuenta.
 *
 * @returns Objeto con las razones, estados de carga/error y función para obtenerlas
 *
 * @example
 * ```typescript
 * const { reasons, loading, error, fetchReasons } = useDeletionReasons();
 * ```
 */
export const useDeletionReasons = () => {
  const [reasons, setReasons] = useState<DeletionReason[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  // ✅ Ref local para almacenar las razones actuales y evitar dependencias
  const reasonsRef = useRef<DeletionReason[]>([]);

  /**
   * Obtiene las razones de eliminación de cuenta desde el servidor.
   */
  const fetchReasons = useCallback(
    async (force = false) => {
      // ✅ Evitar llamadas redundantes si ya se cargó y no es forzado (compartido a nivel de módulo)
      if (!force && reasonsLoadedRef.current && sharedReasonsRef.current.length > 0) {
        setReasons(sharedReasonsRef.current);
        reasonsRef.current = sharedReasonsRef.current;
        return sharedReasonsRef.current;
      }

      // ✅ Evitar múltiples llamadas simultáneas (compartido a nivel de módulo)
      if (fetchingReasonsRef.current) {
        // Retornar las razones actuales si hay una petición en curso
        return reasonsRef.current;
      }

      fetchingReasonsRef.current = true;
      setLoading(true);
      setError(null);

      return new Promise<DeletionReason[]>((resolve, reject) => {
        startTransition(async () => {
          try {
            // Llamar directamente al use case desde el cliente
            const deletionReasons = await getDeletionReasonsUseCase(totalBackendFetcher);
            setReasons(deletionReasons);
            reasonsRef.current = deletionReasons;
            sharedReasonsRef.current = deletionReasons;
            reasonsLoadedRef.current = true;
            resolve(deletionReasons);
          } catch (e: any) {
            // El use case ya preserva la estructura de errores del backend
            const errorMessage =
              e?.response?.data?.message ??
              e?.response?.data?.status?.message ??
              e?.message ??
              'Error al cargar las razones de eliminación';
            setError(errorMessage);
            reasonsLoadedRef.current = false; // Permitir reintento en caso de error
            reject(e instanceof Error ? e : new Error(errorMessage));
          } finally {
            setLoading(false);
            fetchingReasonsRef.current = false;
          }
        });
      });
    },
    [startTransition]
  ); // Sin dependencias para evitar re-creaciones

  /**
   * Carga las razones de eliminación al montar el componente
   * Solo carga si no hay datos compartidos disponibles
   */
  useEffect(() => {
    // ✅ Si ya hay datos compartidos, copiarlos al estado local
    if (reasonsLoadedRef.current && sharedReasonsRef.current.length > 0) {
      setReasons(sharedReasonsRef.current);
      reasonsRef.current = sharedReasonsRef.current;
      return;
    }

    // ✅ Si no hay datos compartidos y no hay una petición en curso, cargar
    if (!fetchingReasonsRef.current) {
      fetchReasons();
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const isLoading = Boolean(loading ?? false) || Boolean(isPending ?? false);

  return {
    reasons,
    loading: isLoading,
    error,
    fetchReasons,
  };
};

/**
 * Hook para eliminar la cuenta del usuario.
 *
 * Proporciona funcionalidad para eliminar la cuenta del usuario actual
 * usando el endpoint DELETE /auth/account.
 *
 * @returns Objeto con función de eliminación y estado de carga
 *
 * @example
 * ```typescript
 * const { deleteAccount, loading } = useDeleteAccount();
 *
 * await deleteAccount({
 *   reasonId: "550e8400-e29b-41d4-a716-446655440000",
 *   comment: "No uso la aplicación con frecuencia"
 * });
 * ```
 */
export const useDeleteAccount = () => {
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  /**
   * Elimina la cuenta del usuario actual.
   *
   * Llama directamente al use case desde el cliente.
   */
  const deleteAccount = useCallback(
    async (input: DeleteAccountInput) => {
      return new Promise((resolve, reject) => {
        startTransition(async () => {
          setError(null);
          try {
            // Validación básica
            if (!input.reasonId) {
              const error = new Error('El reasonId es requerido');
              (error as any).response = { status: 400 };
              setError(error.message);
              reject(error);
              return;
            }

            // Llamar directamente al use case desde el cliente
            const result = await deleteAccountUseCase(totalBackendFetcher, input);

            resolve(result);
          } catch (e: any) {
            // El use case ya preserva la estructura de errores del backend
            // Extraer mensaje de error con prioridad
            const errorMessage =
              e?.response?.data?.message ??
              e?.response?.data?.status?.message ??
              e?.message ??
              'Error al eliminar la cuenta';
            setError(errorMessage);

            // Mantener estructura de error compatible con componentes existentes
            reject(e instanceof Error ? e : new Error(errorMessage));
          }
        });
      });
    },
    [startTransition]
  );

  return {
    deleteAccount,
    loading: isPending,
    error,
  };
};
