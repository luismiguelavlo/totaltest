'use server';

import { updateImmovableUseCase } from '@/core/use-cases/immovables/update-immovable.use-case';
import { totalBackendFetcher } from '@/config/total_backend.adapter';
import { Immovable, ImmovableUpdateInput } from '@/core/entities/immovable.entity';
import { getErrorStatus, getErrorMessage, isAxiosHttpError } from '@/core/types/error.types';

/**
 * Resultado de la Server Action para actualizar inmovable
 */
export interface UpdateImmovableActionResult {
  success: boolean;
  data?: Immovable;
  error?: string;
  statusCode?: number;
}

/**
 * Valida los campos del input de actualización
 * @param input - Campos a validar
 * @returns Error si hay algún campo inválido, null si la validación es exitosa
 */
const validateUpdateFields = (input: ImmovableUpdateInput): { error: string; statusCode: number } | null => {
  if (input.name !== undefined && !input.name.trim()) {
    return { error: 'El nombre no puede estar vacío', statusCode: 400 };
  }

  if (input.departmentId !== undefined && input.departmentId <= 0) {
    return { error: 'El ID del departamento debe ser mayor a 0', statusCode: 400 };
  }

  if (input.municipalityId !== undefined && input.municipalityId <= 0) {
    return { error: 'El ID del municipio debe ser mayor a 0', statusCode: 400 };
  }

  if (input.address !== undefined && !input.address.trim()) {
    return { error: 'La dirección no puede estar vacía', statusCode: 400 };
  }

  return null;
};

/**
 * Server Action para actualizar un inmovable existente
 * 
 * Actualiza los campos de un inmovable existente.
 * Requiere autenticación del usuario.
 * 
 * Ventajas de usar Server Action:
 * - Se ejecuta en el servidor (más seguro)
 * - Usa cookies HttpOnly del backend automáticamente (withCredentials: true)
 * - No expone detalles de error al cliente
 * - Validación de datos en el servidor
 * 
 * @param id - ID del inmovable a actualizar
 * @param input - Campos a actualizar (todos opcionales)
 * @returns Resultado de la operación con el inmovable actualizado si es exitoso
 * 
 * @example
 * ```typescript
 * "use client";
 * 
 * import { updateImmovableAction } from "@/actions/immovables/update-immovable.action";
 * 
 * const result = await updateImmovableAction("immovable-id", {
 *   name: "Mi Casa Actualizada",
 *   address: "Nueva dirección 123"
 * });
 * 
 * if (result.success && result.data) {
 *   console.log(`Inmovable actualizado: ${result.data.id}`);
 * }
 * ```
 */
export async function updateImmovableAction(
  id: string,
  input: ImmovableUpdateInput
): Promise<UpdateImmovableActionResult> {
  try {
    // Las cookies HttpOnly (access_token, refresh_token) se envían automáticamente
    // con totalBackendFetcher que tiene withCredentials: true
    // El backend validará las cookies automáticamente

    // Validar que el ID esté presente
    if (!id?.trim()) {
      return {
        success: false,
        error: 'El ID del inmovable es requerido',
        statusCode: 400,
      };
    }

    // Validar que haya al menos un campo para actualizar
    const hasFieldsToUpdate = 
      input.name !== undefined ||
      input.immovableType !== undefined ||
      input.departmentId !== undefined ||
      input.municipalityId !== undefined ||
      input.address !== undefined ||
      input.notes !== undefined;

    if (!hasFieldsToUpdate) {
      return {
        success: false,
        error: 'Debe proporcionar al menos un campo para actualizar',
        statusCode: 400,
      };
    }

    // Validar campos si están presentes
    const validationError = validateUpdateFields(input);
    if (validationError) {
      return {
        success: false,
        error: validationError.error,
        statusCode: validationError.statusCode,
      };
    }

    // Ejecutar use case (reutiliza lógica existente)
    const immovable = await updateImmovableUseCase(totalBackendFetcher, id, input);
    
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
    let errorMessage = 'Error al actualizar el inmovable';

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

