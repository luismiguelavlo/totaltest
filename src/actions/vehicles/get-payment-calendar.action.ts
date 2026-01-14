'use server';

// Nota: maxDuration no se puede exportar aquí porque este archivo se importa
// desde Client Components (usePaymentCalendar.ts), lo que causa un error del bundler.
// Esta Server Action usará el timeout por defecto de Next.js (10 segundos).

import { cache } from 'react';
import { getPaymentCalendarUseCase } from '@/core/use-cases/vehicles/get-payment-calendar.use-case';
import { totalBackendFetcher } from '@/config/total_backend.adapter';
import { PaymentCalendar } from '@/core/entities/payment-calendar.entity';
import { getErrorStatus, getErrorMessage, isAxiosHttpError } from '@/core/types/error.types';

/**
 * Resultado de la Server Action para obtener calendario de pagos
 */
export interface GetPaymentCalendarActionResult {
  success: boolean;
  data?: PaymentCalendar;
  error?: string;
  statusCode?: number;
}

/**
 * Server Action para obtener el calendario de pagos de vehículos
 * 
 * Obtiene el calendario de pagos para todos los vehículos del usuario autenticado,
 * agrupado por fecha y luego por vehículo (placa).
 * Los resultados se cachean automáticamente para mejorar el rendimiento.
 * 
 * El calendario incluye recordatorios para:
 * - SOAT: Desde vehicles_debts (solo no pagados)
 * - TECNICOMECANICO: Desde vehicles_debts (solo no pagados)
 * - IMPUESTO_DEPARTAMENTAL: Desde SCI API calendar
 * - TRANSPORTE_MUNICIPAL: Siempre 31 de diciembre del año actual
 * 
 * Ventajas de usar Server Action:
 * - Se ejecuta en el servidor (más seguro)
 * - Cachea resultados para mejorar rendimiento
 * - Usa cookies HttpOnly del backend automáticamente (withCredentials: true)
 * - No expone detalles de error al cliente
 * 
 * @param month - Mes opcional para filtrar (1-12). Si no se proporciona, obtiene todos los meses.
 * @returns Resultado de la operación con el calendario de pagos si es exitoso
 * 
 * @example
 * ```typescript
 * "use client";
 * 
 * import { getPaymentCalendarAction } from "@/actions/vehicles/get-payment-calendar.action";
 * 
 * // Obtener calendario completo
 * const result = await getPaymentCalendarAction();
 * 
 * // Obtener calendario de un mes específico
 * const resultMonth = await getPaymentCalendarAction(12);
 * 
 * if (result.success && result.data) {
 *   console.log(`Total recordatorios: ${result.data.summary.totalReminders}`);
 * }
 * ```
 */
export const getPaymentCalendarAction = cache(
  async (month?: number): Promise<GetPaymentCalendarActionResult> => {
    try {
      // Validar mes si se proporciona
      if (month !== undefined && (month < 1 || month > 12)) {
        return {
          success: false,
          error: 'El mes debe estar entre 1 y 12',
          statusCode: 400,
        };
      }

      // Las cookies HttpOnly (access_token, refresh_token) se envían automáticamente
      // con totalBackendFetcher que tiene withCredentials: true
      // El backend validará las cookies automáticamente
      const paymentCalendar = await getPaymentCalendarUseCase(totalBackendFetcher, month);
      
      return {
        success: true,
        data: paymentCalendar,
      };
    } catch (error: unknown) {
      // Preservar estructura de errores del backend para UI
      const statusCode = getErrorStatus(error);
      const backendMessage = isAxiosHttpError(error)
        ? error.response?.data?.message ?? error.response?.data?.status?.message
        : undefined;

      // Extraer mensaje de error
      let errorMessage = 'Error al obtener el calendario de pagos';

      if (backendMessage) {
        errorMessage = backendMessage;
      } else {
        errorMessage = getErrorMessage(error, errorMessage);
      }

      return {
        success: false,
        error: errorMessage,
        statusCode,
      };
    }
  }
);

