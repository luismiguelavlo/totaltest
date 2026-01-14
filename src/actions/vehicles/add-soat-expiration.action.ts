'use server';

export const maxDuration = 60; // Timeout máximo de 60 segundos

import { addSoatExpirationUseCase } from '@/core/use-cases/vehicles/add-soat-expiration.use-case';
import { totalBackendFetcher } from '@/config/total_backend.adapter';
import { AddSoatExpirationInput, AddSoatExpirationResponse } from '@/core/entities/vehicle.entity';
import { getErrorStatus, getErrorMessage, isAxiosHttpError } from '@/core/types/error.types';

/**
 * Resultado de la Server Action para agregar fecha de expiración de SOAT
 */
export interface AddSoatExpirationActionResult {
  success: boolean;
  data?: AddSoatExpirationResponse;
  error?: string;
  statusCode?: number;
}

/**
 * Server Action para agregar fecha de expiración de SOAT a un vehículo existente
 *
 * Agrega o actualiza la fecha de expiración del SOAT de un vehículo.
 * Requiere autenticación del usuario.
 *
 * Ventajas de usar Server Action:
 * - Se ejecuta en el servidor (más seguro)
 * - Usa cookies HttpOnly del backend automáticamente (withCredentials: true)
 * - No expone detalles de error al cliente
 * - Validación de formato de fecha en el servidor
 *
 * @param input - Input con la placa del vehículo y la fecha de expiración en formato dd-MM-yyyy
 * @returns Resultado de la operación con el vehículo actualizado si es exitoso
 *
 * @example
 * ```typescript
 * "use client";
 *
 * import { addSoatExpirationAction } from "@/actions/vehicles/add-soat-expiration.action";
 *
 * const result = await addSoatExpirationAction({
 *   plate: "ABC123",
 *   date: "31-12-2025"
 * });
 *
 * if (result.success && result.data) {
 *   console.log(`SOAT actualizado: ${result.data.data.vehicle.soatExpiration}`);
 * }
 * ```
 */
export async function addSoatExpirationAction(input: AddSoatExpirationInput): Promise<AddSoatExpirationActionResult> {
  try {
    // Las cookies HttpOnly (access_token, refresh_token) se envían automáticamente
    // con totalBackendFetcher que tiene withCredentials: true
    // El backend validará las cookies automáticamente

    // Validar que la placa esté presente
    if (!input.plate?.trim()) {
      return {
        success: false,
        error: 'La placa es requerida',
        statusCode: 400,
      };
    }

    // Validar que la fecha esté presente
    if (!input.date?.trim()) {
      return {
        success: false,
        error: 'La fecha de expiración es requerida',
        statusCode: 400,
      };
    }

    // Validar formato de fecha (dd-MM-yyyy)
    const dateRegex = /^\d{2}-\d{2}-\d{4}$/;
    if (!dateRegex.test(input.date)) {
      return {
        success: false,
        error: 'La fecha debe estar en formato dd-MM-yyyy (ej: 31-12-2025)',
        statusCode: 400,
      };
    }

    // Validar que la fecha sea válida
    const [day, month, year] = input.date.split('-').map(Number);
    const date = new Date(year, month - 1, day);

    if (date.getDate() !== day || date.getMonth() !== month - 1 || date.getFullYear() !== year) {
      return {
        success: false,
        error: 'La fecha proporcionada no es válida',
        statusCode: 400,
      };
    }

    // Ejecutar use case (reutiliza lógica existente)
    const response = await addSoatExpirationUseCase(totalBackendFetcher, input);

    return {
      success: true,
      data: response,
    };
  } catch (error: unknown) {
    // Preservar estructura de errores del backend para UI
    const statusCode = getErrorStatus(error);
    const backendMessage = isAxiosHttpError(error)
      ? error.response?.data?.message ?? error.response?.data?.status?.message
      : undefined;

    // Extraer mensaje de error
    let errorMessage = 'Error al agregar la fecha de expiración de SOAT';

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
