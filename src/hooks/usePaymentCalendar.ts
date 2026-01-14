"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { totalBackendFetcher } from "@/config/total_backend.adapter";
import { PaymentCalendar } from "@/core/entities/payment-calendar.entity";
import { getPaymentCalendarUseCase } from "@/core/use-cases/vehicles/get-payment-calendar.use-case";
import { useAuth } from "@/hooks";
import { getCachedPaymentCalendar, setCachedPaymentCalendar, clearPaymentCalendarCache } from "@/utils/entitiesCache";

/**
 * Hook personalizado para obtener y gestionar el calendario de pagos de vehículos.
 *
 * Este hook proporciona funcionalidad para:
 * - Cargar el calendario de pagos desde la API
 * - Manejar estados de carga y errores
 * - Recargar el calendario cuando sea necesario
 *
 * @public
 * @example
 * ```tsx
 * const {
 *   paymentCalendar,
 *   loading,
 *   error,
 *   fetchPaymentCalendar,
 *   refetch
 * } = usePaymentCalendar();
 *
 * useEffect(() => {
 *   fetchPaymentCalendar();
 * }, []);
 * ```
 */
export const usePaymentCalendar = () => {
  const [paymentCalendar, setPaymentCalendar] = useState<PaymentCalendar | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { isAuthenticated, isGuestMode } = useAuth();
  
  // Ref para evitar múltiples llamadas simultáneas
  const fetchingRef = useRef(false);
  // Ref para trackear si ya se cargó el calendario
  const loadedRef = useRef(false);

  /**
   * Obtiene el calendario de pagos del usuario autenticado
   *
   * @param month - Número del mes (1-12) para filtrar las vigencias. Si no se proporciona, carga todas las vigencias.
   * @param year - Año para el cache. Si no se proporciona, usa el año actual.
   * @returns Promise que resuelve cuando la carga se completa
   * @throws Error si la petición falla
   */
  const fetchPaymentCalendar = useCallback(async (month?: number, year?: number) => {
    // No cargar si es modo invitado o no está autenticado
    if (isGuestMode || !isAuthenticated) {
      return;
    }

    // Evitar múltiples llamadas simultáneas
    if (fetchingRef.current) {
      return;
    }

    // Obtener año actual si no se proporciona
    const currentYear = year ?? new Date().getFullYear();

    // ✨ Verificar cache (global si no hay mes, o por mes si se especifica)
    const cachedCalendar = getCachedPaymentCalendar(month, currentYear);
    if (cachedCalendar) {
      setPaymentCalendar(cachedCalendar);
      loadedRef.current = true;
      return; // Usar cache, no hacer llamada a API
    }

    fetchingRef.current = true;
    setLoading(true);
    setError(null);
    try {
      const calendar = await getPaymentCalendarUseCase(totalBackendFetcher, month);
      
      // ✨ Guardar en cache (global si no hay mes, o por mes si se especifica)
      setCachedPaymentCalendar(calendar, month, currentYear);
      
      setPaymentCalendar(calendar);
      loadedRef.current = true;
    } catch (e: any) {
      const errorMessage = e?.message ?? 'Error al cargar el calendario de pagos';
      setError(errorMessage);
    } finally {
      setLoading(false);
      fetchingRef.current = false;
    }
  }, [isAuthenticated, isGuestMode]);

  /**
   * Recarga el calendario de pagos (fuerza recarga desde API, ignorando cache)
   */
  const refetch = useCallback(async () => {
    loadedRef.current = false;
    // Limpiar cache para forzar recarga desde API
    clearPaymentCalendarCache();
    await fetchPaymentCalendar();
  }, [fetchPaymentCalendar]);

  /**
   * Carga el calendario al montar el componente (solo una vez)
   */
  useEffect(() => {
    if (!loadedRef.current && !fetchingRef.current && !isGuestMode && isAuthenticated) {
      fetchPaymentCalendar();
    }
  }, [fetchPaymentCalendar, isGuestMode, isAuthenticated]);

  return {
    paymentCalendar,
    loading,
    error,
    fetchPaymentCalendar,
    refetch,
  };
};

