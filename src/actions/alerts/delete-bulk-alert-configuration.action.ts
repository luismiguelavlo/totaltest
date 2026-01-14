'use server';

import { deleteBulkAlertConfigurationUseCase, DeleteBulkAlertConfigurationResult } from '@/core/use-cases/alerts/delete-bulk-alert-configuration.use-case';
import { totalBackendFetcher } from '@/config/total_backend.adapter';
import { getErrorStatus, getErrorMessage, isAxiosHttpError } from '@/core/types/error.types';

/**
 * Resultado de la Server Action para eliminar configuraciones de alerta masivamente
 */
export interface DeleteBulkAlertConfigurationActionResult {
  success: boolean;
  data?: DeleteBulkAlertConfigurationResult;
  error?: string;
  statusCode?: number;
}

/**
 * Server Action para eliminar TODAS las configuraciones de alerta de un tipo específico
 * 
 * Elimina todas las configuraciones de alerta del tipo especificado (vehicles o immovables)
 * para el usuario autenticado.
 * 
 * ⚠️ WARNING: Esta operación elimina permanentemente todas las configuraciones del tipo.
 * Esta acción no se puede deshacer.
 * 
 * Ventajas de usar Server Action:
 * - Se ejecuta en el servidor (más seguro)
 * - Usa cookies HttpOnly del backend automáticamente (withCredentials: true)
 * - No expone detalles de error al cliente
 * - Mejor manejo de errores del backend
 * 
 * @param type - Tipo de configuraciones a eliminar: "vehicles" o "immovables"
 * @returns Resultado de la operación con count y type de configuraciones eliminadas si es exitoso
 * 
 * @example
 * ```typescript
 * "use client";
 * 
 * import { deleteBulkAlertConfigurationAction } from "@/actions/alerts/delete-bulk-alert-configuration.action";
 * 
 * const result = await deleteBulkAlertConfigurationAction("vehicles");
 * 
 * if (result.success && result.data) {
 *   console.log(`Se eliminaron ${result.data.count} configuraciones de tipo ${result.data.type}`);
 * }
 * ```
 */
export async function deleteBulkAlertConfigurationAction(
  type: "vehicles" | "immovables"
): Promise<DeleteBulkAlertConfigurationActionResult> {
  try {
    // Las cookies HttpOnly (access_token, refresh_token) se envían automáticamente
    // con totalBackendFetcher que tiene withCredentials: true
    // El backend validará las cookies automáticamente

    // Validar que type esté presente y sea válido
    if (!type || (type !== "vehicles" && type !== "immovables")) {
      return {
        success: false,
        error: 'El type es requerido y debe ser "vehicles" o "immovables"',
        statusCode: 400,
      };
    }

    // Ejecutar use case (reutiliza lógica existente)
    const result = await deleteBulkAlertConfigurationUseCase(totalBackendFetcher, type);
    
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

    // Extraer mensaje de error
    let errorMessage = 'Error al eliminar las configuraciones de alerta';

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


