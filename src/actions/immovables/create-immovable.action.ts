'use server';

import { createImmovableUseCase } from '@/core/use-cases/immovables/create-immovable.use-case';
import { totalBackendFetcher } from '@/config/total_backend.adapter';
import { Immovable, ImmovableCreateInput } from '@/core/entities/immovable.entity';
import { getErrorStatus, getErrorMessage, isAxiosHttpError } from '@/core/types/error.types';

/**
 * Resultado de la Server Action para crear inmovable
 */
export interface CreateImmovableActionResult {
  success: boolean;
  data?: Immovable;
  error?: string;
  statusCode?: number;
}

/**
 * Server Action para crear un nuevo inmovable (propiedad)
 *
 * Crea un nuevo inmovable con los datos proporcionados.
 * Requiere autenticación del usuario.
 *
 * Ventajas de usar Server Action:
 * - Se ejecuta en el servidor (más seguro)
 * - Usa cookies HttpOnly del backend automáticamente (withCredentials: true)
 * - No expone detalles de error al cliente
 * - Validación de datos en el servidor
 *
 * @param input - Datos del inmovable a crear
 * @returns Resultado de la operación con el inmovable creado si es exitoso
 *
 * @example
 * ```typescript
 * "use client";
 *
 * import { createImmovableAction } from "@/actions/immovables/create-immovable.action";
 *
 * const result = await createImmovableAction({
 *   name: "Mi Casa",
 *   immovableType: "house",
 *   departmentId: 28,
 *   municipalityId: 1,
 *   address: "Calle 123 #45-67",
 *   notes: "Casa familiar"
 * });
 *
 * if (result.success && result.data) {
 *   console.log(`Inmovable creado: ${result.data.id}`);
 * }
 * ```
 */
export async function createImmovableAction(input: ImmovableCreateInput): Promise<CreateImmovableActionResult> {
  try {
    // Las cookies HttpOnly (access_token, refresh_token) se envían automáticamente
    // con totalBackendFetcher que tiene withCredentials: true
    // El backend validará las cookies automáticamente

    // Validar input básico
    if (!input.name?.trim()) {
      return {
        success: false,
        error: 'El nombre del inmovable es requerido',
        statusCode: 400,
      };
    }

    if (!input.immovableType) {
      return {
        success: false,
        error: 'El tipo de inmovable es requerido',
        statusCode: 400,
      };
    }

    if (!input.departmentId || input.departmentId <= 0) {
      return {
        success: false,
        error: 'El departamento es requerido',
        statusCode: 400,
      };
    }

    if (!input.municipalityId || input.municipalityId <= 0) {
      return {
        success: false,
        error: 'El municipio es requerido',
        statusCode: 400,
      };
    }

    if (!input.address?.trim()) {
      return {
        success: false,
        error: 'La dirección es requerida',
        statusCode: 400,
      };
    }

    // Ejecutar use case (reutiliza lógica existente)
    const immovable = await createImmovableUseCase(totalBackendFetcher, input);

    return {
      success: true,
      data: immovable,
    };
  } catch (error: unknown) {
    // Preservar estructura de errores del backend para UI
    const statusCode = getErrorStatus(error);
    const backendMessage = isAxiosHttpError(error)
      ? error.response?.data?.message ?? error.response?.data?.status?.message
      : undefined;

    // Extraer mensaje de error
    let errorMessage = 'Error al crear el inmovable';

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
