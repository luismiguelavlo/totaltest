'use server';

import { createAlertConfigurationUseCase, CreateAlertConfigurationResult } from '@/core/use-cases/alerts/create-alert-configuration.use-case';
import { totalBackendFetcher } from '@/config/total_backend.adapter';
import { CreateAlertConfigurationInput } from '@/core/entities/alert.entity';
import { getErrorStatus, getErrorMessage, isAxiosHttpError } from '@/core/types/error.types';

/**
 * Resultado de la Server Action para crear configuración de alerta
 */
export interface CreateAlertConfigurationActionResult {
  success: boolean;
  data?: CreateAlertConfigurationResult;
  error?: string;
  statusCode?: number;
}

/**
 * Server Action para crear una nueva configuración de alerta
 * 
 * Soporta tres modos:
 * 1. Crear para un reminder específico (reminderId)
 * 2. Crear para todas las deudas vehiculares (type: "vehicles")
 * 3. Crear para todos los recordatorios de inmuebles (type: "immovables")
 * 
 * Ventajas de usar Server Action:
 * - Se ejecuta en el servidor (más seguro)
 * - Usa cookies HttpOnly del backend automáticamente (withCredentials: true)
 * - No expone detalles de error al cliente
 * - Mejor manejo de errores del backend
 * 
 * @param input - Datos para crear la configuración de alerta
 * @returns Resultado de la operación con configuración individual o resultado masivo si es exitoso
 * 
 * @example
 * ```typescript
 * "use client";
 * 
 * import { createAlertConfigurationAction } from "@/actions/alerts/create-alert-configuration.action";
 * 
 * // Mode 1: Single reminder
 * const result = await createAlertConfigurationAction({
 *   reminderId: "625a2ac2-ffcf-48a2-aca3-248b3eb05795",
 *   alertTimeId: "a1b2c3d4-1234-5678-90ab-cdef12345678",
 *   notificationChannels: ["email", "sms"]
 * });
 * 
 * // Mode 2: All vehicles
 * const result = await createAlertConfigurationAction({
 *   alertTimeId: "a1b2c3d4-1234-5678-90ab-cdef12345678",
 *   type: "vehicles",
 *   notificationChannels: ["wpp"]
 * });
 * ```
 */
export async function createAlertConfigurationAction(
  input: CreateAlertConfigurationInput
): Promise<CreateAlertConfigurationActionResult> {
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

    // Validar que reminderId y type no se usen juntos
    if (input.reminderId && input.type) {
      return {
        success: false,
        error: 'reminderId y type son mutuamente excluyentes',
        statusCode: 400,
      };
    }

    // Validar que al menos uno de reminderId o type esté presente
    if (!input.reminderId && !input.type) {
      return {
        success: false,
        error: 'Se debe proporcionar reminderId o type',
        statusCode: 400,
      };
    }

    // Ejecutar use case (reutiliza lógica existente)
    const result = await createAlertConfigurationUseCase(totalBackendFetcher, input);
    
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
    let errorMessage = 'Error al crear la configuración de alerta';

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


