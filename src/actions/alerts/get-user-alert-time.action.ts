'use server';

import { getUserAlertTimeUseCase } from '@/core/use-cases/alerts/get-user-alert-time.use-case';
import { totalBackendFetcher } from '@/config/total_backend.adapter';
import { AlertTime } from '@/core/entities/alert.entity';
import { getErrorStatus, getErrorMessage, isAxiosHttpError } from '@/core/types/error.types';

/**
 * Resultado de la Server Action para obtener alert time del usuario
 */
export interface GetUserAlertTimeActionResult {
  success: boolean;
  data?: AlertTime | null;
  error?: string;
  statusCode?: number;
}

/**
 * Server Action para obtener el alert time configurado por el usuario autenticado
 * 
 * Obtiene el alert time que el usuario autenticado ha configurado para sus alertas.
 * Como los usuarios configuran el mismo alert time para todos sus recordatorios,
 * este endpoint retorna la información completa del alert time desde cualquiera
 * de las configuraciones de alerta del usuario.
 * 
 * Retorna `null` si el usuario no tiene ninguna configuración de alerta.
 * 
 * Ventajas de usar Server Action:
 * - Se ejecuta en el servidor (más seguro)
 * - Usa cookies HttpOnly del backend automáticamente (withCredentials: true)
 * - No expone detalles de error al cliente
 * - Mejor manejo de errores del backend
 * 
 * @returns Resultado de la operación con el alert time del usuario si es exitoso
 * 
 * @example
 * ```typescript
 * "use client";
 * 
 * import { getUserAlertTimeAction } from "@/actions/alerts/get-user-alert-time.action";
 * 
 * const result = await getUserAlertTimeAction();
 * 
 * if (result.success) {
 *   if (result.data) {
 *     console.log(`Alert time: ${result.data.name} (${result.data.daysBefore} días antes)`);
 *   } else {
 *     console.log("El usuario no tiene alertas configuradas");
 *   }
 * }
 * ```
 */
export async function getUserAlertTimeAction(): Promise<GetUserAlertTimeActionResult> {
  try {
    // Las cookies HttpOnly (access_token, refresh_token) se envían automáticamente
    // con totalBackendFetcher que tiene withCredentials: true
    // El backend validará las cookies automáticamente
    const alertTime = await getUserAlertTimeUseCase(totalBackendFetcher);
    
    return {
      success: true,
      data: alertTime,
    };
  } catch (error: unknown) {
    // Preservar estructura de errores del backend para UI
    const statusCode = getErrorStatus(error);
    const backendMessage = isAxiosHttpError(error)
      ? error.response?.data?.message ?? error.response?.data?.status?.message
      : undefined;

    // Extraer mensaje de error
    let errorMessage = 'Error al obtener el alert time del usuario';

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


