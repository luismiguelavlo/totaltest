'use server';

import { updateBulkAlertConfigurationUseCase, UpdateBulkAlertConfigurationResult } from '@/core/use-cases/alerts/update-bulk-alert-configuration.use-case';
import { totalBackendFetcher } from '@/config/total_backend.adapter';
import { UpdateBulkAlertConfigurationInput } from '@/core/entities/alert.entity';
import { getErrorStatus, getErrorMessage, isAxiosHttpError, getValidationErrors } from '@/core/types/error.types';

/**
 * Resultado de la Server Action para actualizar configuraciones de alerta masivamente
 */
export interface UpdateBulkAlertConfigurationActionResult {
  success: boolean;
  data?: UpdateBulkAlertConfigurationResult;
  error?: string;
  statusCode?: number;
  backendErrors?: string[];
}

/**
 * Server Action para actualizar TODAS las configuraciones de alerta de un tipo específico
 * 
 * Actualiza todas las configuraciones de alerta del tipo especificado (vehicles o immovables)
 * para el usuario autenticado. El alertTimeId se aplica a todas las configuraciones del tipo.
 * 
 * Ventajas de usar Server Action:
 * - Se ejecuta en el servidor (más seguro)
 * - Usa cookies HttpOnly del backend automáticamente (withCredentials: true)
 * - No expone detalles de error al cliente
 * - Mejor manejo de errores del backend
 * 
 * @param input - Datos para actualizar las configuraciones (alertTimeId, type, y opcionalmente notificationChannels e isActive)
 * @returns Resultado de la operación con count, type y array de configuraciones actualizadas si es exitoso
 * 
 * @example
 * ```typescript
 * "use client";
 * 
 * import { updateBulkAlertConfigurationAction } from "@/actions/alerts/update-bulk-alert-configuration.action";
 * 
 * const result = await updateBulkAlertConfigurationAction({
 *   alertTimeId: "a1b2c3d4-1234-5678-90ab-cdef12345678",
 *   type: "vehicles",
 *   notificationChannels: ["email", "push"],
 *   isActive: true
 * });
 * 
 * if (result.success && result.data) {
 *   console.log(`Se actualizaron ${result.data.count} configuraciones`);
 * }
 * ```
 */
export async function updateBulkAlertConfigurationAction(
  input: UpdateBulkAlertConfigurationInput
): Promise<UpdateBulkAlertConfigurationActionResult> {
  try {
    // Las cookies HttpOnly (access_token, refresh_token) se envían automáticamente
    // con totalBackendFetcher que tiene withCredentials: true
    // El backend validará las cookies automáticamente

    // Validar que alertTimeId esté presente
    if (!input.alertTimeId) {
      return {
        success: false,
        error: 'El alertTimeId es requerido',
        statusCode: 400,
      };
    }

    // Validar que type esté presente
    if (!input.type || (input.type !== "vehicles" && input.type !== "immovables")) {
      return {
        success: false,
        error: 'El type es requerido y debe ser "vehicles" o "immovables"',
        statusCode: 400,
      };
    }

    // Ejecutar use case (reutiliza lógica existente)
    const result = await updateBulkAlertConfigurationUseCase(totalBackendFetcher, input);
    
    return {
      success: true,
      data: result,
    };
  } catch (error: unknown) {
    // Preservar estructura de errores del backend para UI
    const statusCode = getErrorStatus(error);
    const backendMessage = isAxiosHttpError(error)
      ? error.response?.data?.message ?? error.response?.data?.status?.message
      : undefined;
    const backendErrors = getValidationErrors(error);

    // Extraer mensaje de error
    let errorMessage = 'Error al actualizar las configuraciones de alerta';

    if (backendMessage) {
      errorMessage = backendMessage;
    } else {
      errorMessage = getErrorMessage(error, errorMessage);
    }

    return {
      success: false,
      error: errorMessage,
      statusCode,
      backendErrors: backendErrors && backendErrors.length > 0 ? backendErrors : undefined,
    };
  }
}


