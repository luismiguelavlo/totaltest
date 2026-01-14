'use server';

// Nota: maxDuration no se puede exportar aquí porque este archivo se importa
// desde Client Components (useVehicleInfoByPlate.ts), lo que causa un error del bundler.
// Esta Server Action usará el timeout por defecto de Next.js (10 segundos).

import { getVehicleInfoByPlateUseCase } from '@/core/use-cases/vehicles/get-vehicle-info-by-plate.use-case';
import { totalTransitoApiFetcher } from '@/config/total-transito-api.adapter';
import { VehicleInfoByPlate } from '@/core/entities/vehicle.entity';
import { getErrorStatus, getErrorMessage, isAxiosHttpError } from '@/core/types/error.types';

/**
 * Resultado de la Server Action para obtener información de vehículo por placa
 */
export interface GetVehicleInfoByPlateActionResult {
  success: boolean;
  data?: VehicleInfoByPlate;
  error?: string;
  statusCode?: number;
}

/**
 * Server Action para obtener la información completa de un vehículo usando su placa
 *
 * Obtiene información completa de un vehículo incluyendo propietarios asociados.
 * Este servicio puede ser público (no requiere autenticación del usuario).
 *
 * Ventajas de usar Server Action:
 * - Se ejecuta en el servidor (más seguro)
 * - No expone detalles de error al cliente
 * - Validación de datos en el servidor
 *
 * @param plate - Placa del vehículo a consultar
 * @param municipality - Municipio donde se encuentra el vehículo
 * @returns Resultado de la operación con la información del vehículo si es exitoso
 *
 * @example
 * ```typescript
 * "use client";
 *
 * import { getVehicleInfoByPlateAction } from "@/actions/vehicles/get-vehicle-info-by-plate.action";
 *
 * const result = await getVehicleInfoByPlateAction("ABC123", "bucaramanga");
 *
 * if (result.success && result.data) {
 *   console.log(`Propietarios: ${result.data.totalOwners}`);
 *   console.log(`Vehículos: ${result.data.totalVehicles}`);
 * }
 * ```
 */
export async function getVehicleInfoByPlateAction(
  plate: string,
  municipality: string
): Promise<GetVehicleInfoByPlateActionResult> {
  try {
    // Validar que la placa esté presente
    if (!plate?.trim()) {
      return {
        success: false,
        error: 'La placa es requerida',
        statusCode: 400,
      };
    }

    // Validar que el municipio esté presente
    if (!municipality?.trim()) {
      return {
        success: false,
        error: 'El municipio es requerido',
        statusCode: 400,
      };
    }

    // Normalizar placa (mayúsculas, sin espacios)
    const normalizedPlate = plate.trim().toUpperCase();

    const vehicleInfo = await getVehicleInfoByPlateUseCase(totalTransitoApiFetcher, normalizedPlate, municipality);

    // Validar si la respuesta del API indica que no fue exitoso
    // Similar a searchTransitDebtAction (línea 60)
    if (vehicleInfo.raw?.exitoso === false) {
      return {
        success: false,
        error: 'No se encontró información para la placa ingresada',
        statusCode: 404,
      };
    }

    return {
      success: true,
      data: vehicleInfo,
    };
  } catch (error: unknown) {
    // Preservar estructura de errores del backend para UI
    const statusCode = getErrorStatus(error);
    const backendMessage = isAxiosHttpError(error)
      ? error.response?.data?.message ?? error.response?.data?.status?.message
      : undefined;

    // Extraer mensaje de error
    let errorMessage = 'Error al obtener la información del vehículo';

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
