'use server';

// Nota: maxDuration no se puede exportar aquí porque este archivo se importa
// desde Client Components (useVehiclesByDocument.ts), lo que causa un error del bundler.
// Esta Server Action usará el timeout por defecto de Next.js (10 segundos).

import {
  getVehiclesByDocumentUseCase,
  GetVehiclesByDocumentInput,
} from '@/core/use-cases/vehicles/get-vehicles-by-document.use-case';
import { totalIuvaProxyFetcher } from '@/config/total-iuva-proxy.adapter';
import { VehiclesByDocumentResponse } from '@/core/entities/vehicle.entity';
import { getErrorStatus, getErrorMessage, isAxiosHttpError } from '@/core/types/error.types';

/**
 * Resultado de la Server Action para obtener vehículos por documento
 */
export interface GetVehiclesByDocumentActionResult {
  success: boolean;
  data?: VehiclesByDocumentResponse;
  error?: string;
  statusCode?: number;
}

/**
 * Server Action para obtener vehículos asociados a un documento
 *
 * Obtiene todos los vehículos asociados a un número de documento específico.
 * Este servicio puede ser público (no requiere autenticación del usuario).
 *
 * Ventajas de usar Server Action:
 * - Se ejecuta en el servidor (más seguro)
 * - No expone detalles de error al cliente
 * - Validación de datos en el servidor
 *
 * @param input - Parámetros de entrada (cliente y documento)
 * @returns Resultado de la operación con los vehículos si es exitoso
 *
 * @example
 * ```typescript
 * // En un Client Component:
 * "use client";
 *
 * import { getVehiclesByDocumentAction } from "@/actions/vehicles/get-vehicles-by-document.action";
 *
 * const result = await getVehiclesByDocumentAction({
 *   cliente: 1,
 *   documento: "91041043"
 * });
 *
 * if (result.success && result.data) {
 *   console.log(`Se encontraron ${result.data.vehiculos.length} vehículos`);
 * }
 * ```
 */
export async function getVehiclesByDocumentAction(
  input: GetVehiclesByDocumentInput
): Promise<GetVehiclesByDocumentActionResult> {
  try {
    // Validar input
    if (!input.cliente || input.cliente <= 0) {
      return {
        success: false,
        error: 'El cliente es requerido y debe ser mayor a 0',
        statusCode: 400,
      };
    }

    if (!input.documento?.trim()) {
      return {
        success: false,
        error: 'El documento es requerido',
        statusCode: 400,
      };
    }

    const response = await getVehiclesByDocumentUseCase(totalIuvaProxyFetcher, input);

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
    let errorMessage = 'Error al obtener los vehículos por documento';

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
