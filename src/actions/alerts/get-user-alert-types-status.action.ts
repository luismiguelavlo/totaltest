'use server';

import { getUserAlertTypesStatusUseCase } from '@/core/use-cases/alerts/get-user-alert-time.use-case';
import { totalBackendFetcher } from '@/config/total_backend.adapter';
import { UserAlertTypesStatus } from '@/core/entities/alert.entity';
import { getErrorStatus, getErrorMessage, isAxiosHttpError } from '@/core/types/error.types';

/**
 * Resultado de la Server Action para obtener estado de tipos de alertas del usuario
 */
export interface GetUserAlertTypesStatusActionResult {
  success: boolean;
  data?: UserAlertTypesStatus;
  error?: string;
  statusCode?: number;
}

/**
 * Server Action para obtener información sobre qué tipos de alertas tiene configuradas el usuario
 * 
 * Obtiene las configuraciones de alerta del usuario autenticado y determina
 * qué tipos (vehicles, immovables) tiene configurados.
 * 
 * Ventajas de usar Server Action:
 * - Se ejecuta en el servidor (más seguro)
 * - Usa cookies HttpOnly del backend automáticamente (withCredentials: true)
 * - No expone detalles de error al cliente
 * - Mejor manejo de errores del backend
 * 
 * @returns Resultado de la operación con el estado de tipos de alertas si es exitoso
 * 
 * @example
 * ```typescript
 * "use client";
 * 
 * import { getUserAlertTypesStatusAction } from "@/actions/alerts/get-user-alert-types-status.action";
 * 
 * const result = await getUserAlertTypesStatusAction();
 * 
 * if (result.success && result.data) {
 *   console.log(`Tiene alertas de vehículos: ${result.data.hasVehicles}`);
 *   console.log(`Tiene alertas de inmuebles: ${result.data.hasImmovables}`);
 * }
 * ```
 */
export async function getUserAlertTypesStatusAction(): Promise<GetUserAlertTypesStatusActionResult> {
  try {
    // Las cookies HttpOnly (access_token, refresh_token) se envían automáticamente
    // con totalBackendFetcher que tiene withCredentials: true
    // El backend validará las cookies automáticamente
    const status = await getUserAlertTypesStatusUseCase(totalBackendFetcher);
    
    return {
      success: true,
      data: status,
    };
  } catch (error: unknown) {
    // Preservar estructura de errores del backend para UI
    const statusCode = getErrorStatus(error);
    const backendMessage = isAxiosHttpError(error)
      ? error.response?.data?.message ?? error.response?.data?.status?.message
      : undefined;

    // Extraer mensaje de error
    let errorMessage = 'Error al obtener el estado de tipos de alertas del usuario';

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


