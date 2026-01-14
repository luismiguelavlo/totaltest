'use server';

import { updateReminderDueDateUseCase } from '@/core/use-cases/immovables/update-reminder-due-date.use-case';
import { totalBackendFetcher } from '@/config/total_backend.adapter';
import { Reminder, UpdateReminderDueDateInput } from '@/core/entities/immovable.entity';
import { getErrorStatus, getErrorMessage, isAxiosHttpError } from '@/core/types/error.types';

/**
 * Resultado de la Server Action para actualizar fecha de vencimiento de reminder
 */
export interface UpdateReminderDueDateActionResult {
  success: boolean;
  data?: Reminder;
  error?: string;
  statusCode?: number;
}

/**
 * Server Action para actualizar la fecha de vencimiento (dueDate) de un reminder
 * 
 * Actualiza la fecha de vencimiento de un reminder de una propiedad.
 * Requiere autenticación del usuario.
 * 
 * Ventajas de usar Server Action:
 * - Se ejecuta en el servidor (más seguro)
 * - Usa cookies HttpOnly del backend automáticamente (withCredentials: true)
 * - No expone detalles de error al cliente
 * - Validación de formato de fecha en el servidor
 * 
 * @param input - Input con el ID del reminder y la fecha en formato "dd-MM-yyyy"
 * @returns Resultado de la operación con el Reminder actualizado si es exitoso
 * 
 * @example
 * ```typescript
 * "use client";
 * 
 * import { updateReminderDueDateAction } from "@/actions/immovables/update-reminder-due-date.action";
 * 
 * const result = await updateReminderDueDateAction({
 *   reminderId: "5aafcc45-be34-4c4c-9907-975ea5f2824b",
 *   dueDate: "31-12-2025"
 * });
 * 
 * if (result.success && result.data) {
 *   console.log(`Reminder actualizado: ${result.data.id}`);
 * }
 * ```
 */
export async function updateReminderDueDateAction(
  input: UpdateReminderDueDateInput
): Promise<UpdateReminderDueDateActionResult> {
  try {
    // Las cookies HttpOnly (access_token, refresh_token) se envían automáticamente
    // con totalBackendFetcher que tiene withCredentials: true
    // El backend validará las cookies automáticamente

    // Validar que el reminderId esté presente
    if (!input.reminderId?.trim()) {
      return {
        success: false,
        error: 'El ID del reminder es requerido',
        statusCode: 400,
      };
    }

    // Validar que la fecha esté presente
    if (!input.dueDate?.trim()) {
      return {
        success: false,
        error: 'La fecha de vencimiento es requerida',
        statusCode: 400,
      };
    }

    // Validar formato de fecha (dd-MM-yyyy)
    const dateRegex = /^\d{2}-\d{2}-\d{4}$/;
    if (!dateRegex.test(input.dueDate)) {
      return {
        success: false,
        error: 'La fecha debe estar en formato dd-MM-yyyy (ej: 31-12-2025)',
        statusCode: 400,
      };
    }

    // Validar que la fecha sea válida
    const [day, month, year] = input.dueDate.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    
    if (
      date.getDate() !== day ||
      date.getMonth() !== month - 1 ||
      date.getFullYear() !== year
    ) {
      return {
        success: false,
        error: 'La fecha proporcionada no es válida',
        statusCode: 400,
      };
    }

    // Ejecutar use case (reutiliza lógica existente)
    const reminder = await updateReminderDueDateUseCase(totalBackendFetcher, input);
    
    return {
      success: true,
      data: reminder,
    };
  } catch (error: unknown) {
    // Preservar estructura de errores del backend para UI
    const statusCode = getErrorStatus(error);
    const backendMessage = isAxiosHttpError(error)
      ? error.response?.data?.message ?? error.response?.data?.status?.message
      : undefined;

    // Extraer mensaje de error
    let errorMessage = 'Error al actualizar la fecha de vencimiento del reminder';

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

