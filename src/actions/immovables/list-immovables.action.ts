'use server';

import { cache } from 'react';
import { listImmovablesUseCase } from '@/core/use-cases/immovables/list-immovables.use-case';
import { totalBackendFetcher } from '@/config/total_backend.adapter';
import { ImmovableWithReminders } from '@/core/entities/immovable.entity';
import { getErrorStatus, getErrorMessage, isAxiosHttpError } from '@/core/types/error.types';

/**
 * Resultado de la Server Action para listar inmovables
 */
export interface ListImmovablesActionResult {
  success: boolean;
  data?: ImmovableWithReminders[];
  error?: string;
  statusCode?: number;
}

/**
 * Server Action para obtener todos los inmovables del usuario autenticado
 *
 * Obtiene todos los inmovables (propiedades) del usuario con sus reminders.
 * Los resultados se cachean automáticamente para mejorar el rendimiento.
 *
 * Ventajas de usar Server Action:
 * - Se ejecuta en el servidor (más seguro)
 * - Cachea resultados para mejorar rendimiento
 * - Usa cookies HttpOnly del backend automáticamente (withCredentials: true)
 * - No expone detalles de error al cliente
 *
 * @returns Resultado de la operación con los inmovables si es exitoso
 *
 * @example
 * ```typescript
 * "use client";
 *
 * import { listImmovablesAction } from "@/actions/immovables/list-immovables.action";
 *
 * const result = await listImmovablesAction();
 *
 * if (result.success && result.data) {
 *   console.log(`Tienes ${result.data.length} propiedades`);
 * }
 * ```
 */
export const listImmovablesAction = cache(async (): Promise<ListImmovablesActionResult> => {
  try {
    // Las cookies HttpOnly (access_token, refresh_token) se envían automáticamente
    // con totalBackendFetcher que tiene withCredentials: true
    // El backend validará las cookies automáticamente
    const immovables = await listImmovablesUseCase(totalBackendFetcher);

    return {
      success: true,
      data: immovables,
    };
  } catch (error: unknown) {
    // Preservar estructura de errores del backend para UI
    const statusCode = getErrorStatus(error);
    const backendMessage = isAxiosHttpError(error)
      ? error.response?.data?.message ?? error.response?.data?.status?.message
      : undefined;

    // Extraer mensaje de error
    let errorMessage = 'Error al obtener los inmovables';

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
});
