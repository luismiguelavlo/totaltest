"use client";

import { useState, useCallback, useEffect, useRef, useTransition } from "react";
import { UserPayments } from "@/core/entities/payment.entity";
import { getUserPaymentsAction } from "@/actions/payments/get-user-payments.action";
import { GetUserPaymentsInput } from "@/core/use-cases/payments/get-user-payments.use-case";
import { getCachedPayments, setCachedPayments } from "@/utils/paymentsCache";

/**
 * Hook personalizado para obtener y gestionar los pagos del usuario autenticado.
 *
 * Este hook proporciona funcionalidad para:
 * - Cargar pagos del usuario desde la API
 * - Filtrar pagos por vehículo
 * - Manejar estados de carga y errores
 * - Recargar pagos cuando sea necesario
 *
 * @public
 * @example
 * ```tsx
 * const {
 *   userPayments,
 *   loading,
 *   error,
 *   fetchPayments,
 *   refetch
 * } = useUserPayments();
 *
 * useEffect(() => {
 *   fetchPayments();
 * }, []);
 *
 * // Filtrar por vehículo
 * const vehiclePayments = useUserPayments({ vehicleId: "vehicle-uuid" });
 * ```
 */
export const useUserPayments = (input?: GetUserPaymentsInput) => {
  // Inicializar con datos del cache si están disponibles
  const initialCachedPayments = getCachedPayments(input);
  
  // Verificar si el cache inicial tiene datos válidos
  const hasInitialValidData = initialCachedPayments && (
    (initialCachedPayments.payments && initialCachedPayments.payments.length > 0) ||
    (initialCachedPayments.groupedByVehicle && initialCachedPayments.groupedByVehicle.length > 0) ||
    (initialCachedPayments.summary && initialCachedPayments.summary.totalPayments > 0)
  );
  
  const [userPayments, setUserPayments] = useState<UserPayments | null>(
    hasInitialValidData ? initialCachedPayments : null
  );
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  
  // Ref para evitar múltiples llamadas simultáneas
  const fetchingRef = useRef(false);
  // Ref para trackear si ya se cargaron los pagos
  const loadedRef = useRef(!!hasInitialValidData); // Si hay cache válido, ya está "cargado"
  // Ref para trackear el último input usado (para evitar llamadas duplicadas)
  const getInitialLastInput = (): string | null => {
    if (!hasInitialValidData) {
      return null;
    }
    return input ? JSON.stringify(input) : 'default';
  };
  const lastInputRef = useRef<string | null>(getInitialLastInput());

  /**
   * Verifica si el cache tiene información válida almacenada
   * Retorna true si hay datos, false si está vacío o no existe
   */
  const hasValidCacheData = useCallback((cachedPayments: UserPayments | null): boolean => {
    if (!cachedPayments) {
      return false; // No existe cache
    }
    
    // Verificar si el cache tiene información almacenada
    // Consideramos que tiene información si:
    // - Tiene pagos en el array, O
    // - Tiene vehículos agrupados, O
    // - El resumen indica que hay pagos
    const hasPayments = cachedPayments.payments && cachedPayments.payments.length > 0;
    const hasGroupedVehicles = cachedPayments.groupedByVehicle && cachedPayments.groupedByVehicle.length > 0;
    const hasSummaryData = cachedPayments.summary && cachedPayments.summary.totalPayments > 0;
    
    return hasPayments || hasGroupedVehicles || hasSummaryData;
  }, []);

  /**
   * Obtiene los pagos del usuario autenticado
   * 
   * Llama a /user-payments SOLO cuando:
   * 1. No existe cache
   * 2. El cache expiró (más de 5 minutos) - manejado por getCachedPayments
   * 3. El cache existe pero está vacío (sin información almacenada)
   *
   * @returns Promise que resuelve cuando la carga se completa
   * @throws Error si la petición falla
   */
  const fetchPayments = useCallback(async () => {
    // Crear una clave única para el input actual
    const inputKey = input ? JSON.stringify(input) : 'default';
    
    // Si ya se cargó con el mismo input, no hacer otra llamada
    if (lastInputRef.current === inputKey && loadedRef.current) {
      return;
    }

    // Evitar múltiples llamadas simultáneas
    if (fetchingRef.current) {
      return;
    }

    // 1. Intentar obtener del cache
    const cachedPayments = getCachedPayments(input);
    
    // 2. Verificar si el cache tiene información válida
    // Si hay cache válido con datos, usar cache y NO hacer llamada HTTP
    if (cachedPayments && hasValidCacheData(cachedPayments)) {
      setUserPayments(cachedPayments);
      loadedRef.current = true;
      lastInputRef.current = inputKey;
      return; // Usar datos del cache, NO hacer llamada HTTP
    }

    // 3. Llamar a /user-payments si:
    // - No existe cache (cachedPayments === null)
    // - El cache expiró (getCachedPayments retorna null si expiró)
    // - El cache existe pero está vacío (hasValidCacheData retorna false)
    fetchingRef.current = true;
    setError(null);
    
    startTransition(async () => {
      try {
        const result = await getUserPaymentsAction(input);
        
        if (result.success && result.data) {
          // Guardar en cache para próximas navegaciones
          setCachedPayments(input, result.data);
          
          setUserPayments(result.data);
          loadedRef.current = true;
          lastInputRef.current = inputKey; // Guardar el input usado
        } else {
          const errorMessage = result.error ?? 'Error al cargar los pagos';
          setError(errorMessage);
          // No actualizar lastInputRef en caso de error para permitir reintento
        }
      } catch (e: any) {
        const errorMessage = e?.message ?? 'Error al cargar los pagos';
        setError(errorMessage);
        // No actualizar lastInputRef en caso de error para permitir reintento
      } finally {
        fetchingRef.current = false;
      }
    });
  }, [input, hasValidCacheData]);

  /**
   * Recarga los pagos del usuario
   * Limpia el cache antes de recargar para forzar nueva llamada HTTP
   */
  const refetch = useCallback(async () => {
    loadedRef.current = false;
    // Limpiar cache para forzar nueva llamada
    const { clearPaymentsCache } = await import("@/utils/paymentsCache");
    clearPaymentsCache(input);
    await fetchPayments();
  }, [fetchPayments, input]);

  /**
   * Carga los pagos al montar el componente o cuando cambia el input
   * Solo hace llamada HTTP si no hay cache válido o el input cambió
   */
  useEffect(() => {
    // Crear una clave única para el input actual
    const inputKey = input ? JSON.stringify(input) : 'default';
    
    // Verificar si hay cache válido para el input actual
    const cachedPayments = getCachedPayments(input);
    const hasValidData = hasValidCacheData(cachedPayments);
    
    // Si el input cambió, resetear estado
    if (lastInputRef.current !== inputKey) {
      loadedRef.current = false;
    }
    
    // Llamar a fetchPayments si:
    // 1. El input cambió, O
    // 2. No hay cache válido (no existe, expiró, o está vacío)
    if (lastInputRef.current !== inputKey || !hasValidData) {
      if (!fetchingRef.current) {
        fetchPayments();
      }
    } else if (hasValidData && cachedPayments) {
      // Si hay cache válido y el input no cambió, usar cache sin llamada HTTP
      setUserPayments(cachedPayments);
      loadedRef.current = true;
    }
  }, [input, fetchPayments, hasValidCacheData]);

  return {
    userPayments,
    loading: isPending,
    error,
    fetchPayments,
    refetch,
  };
};

