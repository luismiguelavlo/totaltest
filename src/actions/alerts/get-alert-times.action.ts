'use server';

import { cache } from 'react';
import { getAlertTimesUseCase } from '@/core/use-cases/alerts/get-alert-times.use-case';
import { totalBackendFetcher } from '@/config/total_backend.adapter';
import { AlertTime } from '@/core/entities/alert.entity';
import { getErrorStatus, getErrorMessage, isAxiosHttpError } from '@/core/types/error.types';

/**
 * Resultado de la Server Action para obtener opciones de tiempo de alerta
 */
export interface GetAlertTimesActionResult {
  success: boolean;
  data?: AlertTime[];
  error?: string;
  statusCode?: number;
}

/**
 * Server Action para obtener todas las opciones de tiempo de alerta disponibles
 * 
 * Obtiene todas las opciones de tiempo de alerta configuradas en el sistema
 * (e.g., "1 día antes", "7 días antes", etc.).
 * Los resultados se cachean automáticamente para mejorar el rendimiento.
 * 
 * Este endpoint NO requiere autenticación. Puede ser llamado sin token.
 * Solo retorna las opciones que tienen `isActive: true`.
 * 
 * Ventajas de usar Server Action:
 * - Se ejecuta en el servidor (más seguro)
 * - Cachea resultados para mejorar rendimiento
 * - No expone detalles de error al cliente
 * 
 * @returns Resultado de la operación con las opciones de tiempo de alerta si es exitoso
 * 
 * @example
 * ```typescript
 * "use client";
 * 
 * import { getAlertTimesAction } from "@/actions/alerts/get-alert-times.action";
 * 
 * const result = await getAlertTimesAction();
 * 
 * if (result.success && result.data) {
 *   console.log(`Hay ${result.data.length} opciones de tiempo de alerta`);
 * }
 * ```
 */
export const getAlertTimesAction = cache(
  async (): Promise<GetAlertTimesActionResult> => {
    try {
      // Ejecutar use case (reutiliza lógica existente)
      const alertTimes = await getAlertTimesUseCase(totalBackendFetcher);
      
      return {
        success: true,
        data: alertTimes,
      };
    } catch (error: unknown) {
      // Preservar estructura de errores del backend para UI
      const statusCode = getErrorStatus(error);
      const backendMessage = isAxiosHttpError(error)
        ? error.response?.data?.message ?? error.response?.data?.status?.message
        : undefined;

      // Extraer mensaje de error
      let errorMessage = 'Error al obtener las opciones de tiempo de alerta';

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


