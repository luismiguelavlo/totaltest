'use server';

import { cache } from 'react';
import { getUserPaymentsUseCase, GetUserPaymentsInput } from '@/core/use-cases/payments/get-user-payments.use-case';
import { totalBackendFetcher } from '@/config/total_backend.adapter';
import { UserPayments } from '@/core/entities/payment.entity';
import { getErrorStatus, getErrorMessage, isAxiosHttpError } from '@/core/types/error.types';

/**
 * Resultado de la Server Action para obtener pagos del usuario
 */
export interface GetUserPaymentsActionResult {
  success: boolean;
  data?: UserPayments;
  error?: string;
  statusCode?: number;
}

/**
 * Server Action para obtener todos los pagos del usuario autenticado
 * 
 * Obtiene todos los pagos realizados por el usuario, con información de vehículos asociados.
 * Los resultados se cachean automáticamente para mejorar el rendimiento.
 * 
 * Ventajas de usar Server Action:
 * - Se ejecuta en el servidor (más seguro)
 * - Cachea resultados para mejorar rendimiento
 * - Usa cookies HttpOnly del backend automáticamente (withCredentials: true)
 * - No expone detalles de error al cliente
 * 
 * @param input - Parámetros opcionales (vehicleId, plate, page, limit)
 * @returns Resultado de la operación con los pagos del usuario si es exitoso
 * 
 * @example
 * ```typescript
 * "use client";
 * 
 * import { getUserPaymentsAction } from "@/actions/payments/get-user-payments.action";
 * 
 * // Obtener todos los pagos
 * const result = await getUserPaymentsAction();
 * 
 * // Obtener pagos de un vehículo específico
 * const vehicleResult = await getUserPaymentsAction({ vehicleId: "vehicle-uuid" });
 * 
 * if (result.success && result.data) {
 *   console.log(`Total pagos: ${result.data.summary.totalPayments}`);
 * }
 * ```
 */
export const getUserPaymentsAction = cache(
  async (input?: GetUserPaymentsInput): Promise<GetUserPaymentsActionResult> => {
    try {
      // Las cookies HttpOnly (access_token, refresh_token) se envían automáticamente
      // con totalBackendFetcher que tiene withCredentials: true
      // El backend validará las cookies automáticamente
      const payments = await getUserPaymentsUseCase(totalBackendFetcher, input);
      
      return {
        success: true,
        data: payments,
      };
    } catch (error: unknown) {
      // Preservar estructura de errores del backend para UI
      const statusCode = getErrorStatus(error);
      const backendMessage = isAxiosHttpError(error)
        ? error.response?.data?.message ?? error.response?.data?.status?.message
        : undefined;

      // Extraer mensaje de error
      let errorMessage = 'Error al obtener los pagos del usuario';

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

