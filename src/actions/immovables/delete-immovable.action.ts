'use server';

import { deleteImmovableUseCase } from '@/core/use-cases/immovables/delete-immovable.use-case';
import { totalBackendFetcher } from '@/config/total_backend.adapter';
import { getErrorStatus, getErrorMessage, isAxiosHttpError } from '@/core/types/error.types';

/**
 * Resultado de la Server Action para eliminar inmovable
 */
export interface DeleteImmovableActionResult {
  success: boolean;
  data?: boolean;
  error?: string;
  statusCode?: number;
}

/**
 * Server Action para eliminar un inmovable por ID
 * 
 * Elimina un inmovable existente del usuario autenticado.
 * Requiere autenticación del usuario.
 * 
 * Ventajas de usar Server Action:
 * - Se ejecuta en el servidor (más seguro)
 * - Usa cookies HttpOnly del backend automáticamente (withCredentials: true)
 * - No expone detalles de error al cliente
 * - Validación de permisos en el servidor
 * 
 * @param id - ID del inmovable a eliminar
 * @returns Resultado de la operación con true si fue eliminado exitosamente
 * 
 * @example
 * ```typescript
 * "use client";
 * 
 * import { deleteImmovableAction } from "@/actions/immovables/delete-immovable.action";
 * 
 * const result = await deleteImmovableAction("immovable-id");
 * 
 * if (result.success && result.data) {
 *   console.log("Inmovable eliminado exitosamente");
 * }
 * ```
 */
export async function deleteImmovableAction(
  id: string
): Promise<DeleteImmovableActionResult> {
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

    // Ejecutar use case (reutiliza lógica existente)
    const deleted = await deleteImmovableUseCase(totalBackendFetcher, id);
    
    return {
      success: true,
      data: deleted,
    };
  } catch (error: unknown) {
    // Preservar estructura de errores del backend para UI
    const statusCode = getErrorStatus(error);
    const backendMessage = isAxiosHttpError(error)
      ? error.response?.data?.message ?? error.response?.data?.status?.message
      : undefined;

    // Extraer mensaje de error
    let errorMessage = 'Error al eliminar el inmovable';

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

