'use server';

// Nota: maxDuration no se puede exportar aquí porque este archivo se importa
// desde Client Components (useCreateVehiclesBulk.ts), lo que causa un error del bundler.
// Esta Server Action usará el timeout por defecto de Next.js (10 segundos).

import { createVehiclesBulkUseCase } from '@/core/use-cases/vehicles/create-vehicles-bulk.use-case';
import { totalBackendFetcher } from '@/config/total_backend.adapter';
import { CreateVehiclesBulkResponse, CreateVehicleInput } from '@/core/entities/vehicle.entity';
import { getErrorStatus, getErrorMessage, isAxiosHttpError } from '@/core/types/error.types';

/**
 * Resultado de la Server Action para crear vehículos en bulk
 */
export interface CreateVehiclesBulkActionResult {
  success: boolean;
  data?: CreateVehiclesBulkResponse;
  error?: string;
  statusCode?: number;
}

/**
 * Valida el array de vehículos
 * @param vehicles - Array de vehículos a validar
 * @returns Error si hay algún problema, null si la validación es exitosa
 */
const validateVehiclesArray = (vehicles: CreateVehicleInput[]): { error: string; statusCode: number } | null => {
  if (!vehicles || vehicles.length === 0) {
    return { error: 'Debe proporcionar al menos un vehículo', statusCode: 400 };
  }

  if (vehicles.length > 100) {
    return { error: 'No se pueden crear más de 100 vehículos a la vez', statusCode: 400 };
  }

  return null;
};

/**
 * Valida un vehículo individual
 * @param vehicle - Vehículo a validar
 * @param index - Índice del vehículo (para mensajes de error)
 * @returns Error si hay algún problema, null si la validación es exitosa
 */
const validateVehicle = (vehicle: CreateVehicleInput, index: number): { error: string; statusCode: number } | null => {
  if (!vehicle.plate?.trim()) {
    return { error: `El vehículo ${index + 1} debe tener una placa válida`, statusCode: 400 };
  }

  if (!vehicle.model || vehicle.model <= 0) {
    return { error: `El vehículo ${index + 1} debe tener un modelo válido`, statusCode: 400 };
  }

  return null;
};

/**
 * Extrae el mensaje de error del backend
 * @param error - Error de Axios
 * @returns Mensaje de error si existe, undefined si no
 */
const extractBackendMessage = (error: unknown): string | undefined => {
  if (!isAxiosHttpError(error)) {
    return undefined;
  }

  const data = error.response?.data;
  if (!data) {
    return undefined;
  }

  if (typeof data.message === 'string') {
    return data.message;
  }

  if (typeof data.error === 'string') {
    return data.error;
  }

  if (typeof data.status?.message === 'string') {
    return data.status.message;
  }

  return undefined;
};

/**
 * Server Action para crear múltiples vehículos en una sola petición
 *
 * Crea múltiples vehículos asociados al usuario autenticado.
 * Requiere autenticación del usuario.
 *
 * Ventajas de usar Server Action:
 * - Se ejecuta en el servidor (más seguro)
 * - Usa cookies HttpOnly del backend automáticamente (withCredentials: true)
 * - No expone detalles de error al cliente
 * - Validación de datos en el servidor
 *
 * @param vehicles - Array de vehículos a crear (mínimo 1, máximo 100)
 * @returns Resultado de la operación con los vehículos creados si es exitoso
 *
 * @example
 * ```typescript
 * // En un Client Component:
 * "use client";
 *
 * import { createVehiclesBulkAction } from "@/actions/vehicles/create-vehicles-bulk.action";
 *
 * const result = await createVehiclesBulkAction([
 *   {
 *     plate: "ABC123",
 *     model: 2020,
 *     Brand_name: "Toyota",
 *     line_name: "Corolla",
 *     vehicleType: "car"
 *   }
 * ]);
 *
 * if (result.success && result.data) {
 *   console.log(`Se crearon ${result.data.data.created} vehículos`);
 * }
 * ```
 */
export async function createVehiclesBulkAction(
  vehicles: CreateVehicleInput[]
): Promise<CreateVehiclesBulkActionResult> {
  try {
    // Las cookies HttpOnly (access_token, refresh_token) se envían automáticamente
    // con totalBackendFetcher que tiene withCredentials: true
    // El backend validará las cookies automáticamente

    // Validar array de vehículos
    const arrayValidationError = validateVehiclesArray(vehicles);
    if (arrayValidationError) {
      return {
        success: false,
        error: arrayValidationError.error,
        statusCode: arrayValidationError.statusCode,
      };
    }

    // Validar campos requeridos de cada vehículo
    for (let i = 0; i < vehicles.length; i++) {
      const vehicleValidationError = validateVehicle(vehicles[i], i);
      if (vehicleValidationError) {
        return {
          success: false,
          error: vehicleValidationError.error,
          statusCode: vehicleValidationError.statusCode,
        };
      }
    }

    // Ejecutar use case (reutiliza lógica existente)
    const response = await createVehiclesBulkUseCase(totalBackendFetcher, vehicles);

    return {
      success: true,
      data: response,
    };
  } catch (error: unknown) {
    // Preservar estructura de errores del backend para UI
    const statusCode = getErrorStatus(error);

    // Extraer mensaje de error del backend
    // Primero intentar desde el error de Axios (si aún es un AxiosError)
    let backendMessage = extractBackendMessage(error);

    // Si no se encontró y es un AppError, el mensaje ya debería estar en error.message
    // pero si el error original era Axios, intentar extraerlo directamente
    if (!backendMessage && isAxiosHttpError(error)) {
      const responseData = error.response?.data;
      backendMessage = (responseData?.message ?? responseData?.status?.message ?? responseData?.error) as
        | string
        | undefined;
    }

    // Extraer mensaje de error
    // Si es un AppError, usar su mensaje directamente (ya debería tener el mensaje correcto)
    const errorMessage = backendMessage ?? getErrorMessage(error, 'Error al crear los vehículos');

    return {
      success: false,
      error: errorMessage,
      statusCode,
    };
  }
}
