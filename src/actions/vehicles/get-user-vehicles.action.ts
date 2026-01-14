'use server';

// Nota: maxDuration no se puede exportar aquí porque este archivo se importa
// desde Client Components (useUserVehicles.ts), lo que causa un error del bundler.
// Esta Server Action usará el timeout por defecto de Next.js (10 segundos).

import { cache } from 'react';
import { getUserVehiclesUseCase, GetUserVehiclesParams } from '@/core/use-cases/vehicles/get-user-vehicles.use-case';
import { totalBackendFetcher } from '@/config/total_backend.adapter';
import { UserVehiclesResponse } from '@/core/entities/vehicle.entity';
import { getErrorStatus, getErrorMessage, isAxiosHttpError } from '@/core/types/error.types';

/**
 * Resultado de la Server Action para obtener vehículos del usuario
 */
export interface GetUserVehiclesActionResult {
  success: boolean;
  data?: UserVehiclesResponse;
  error?: string;
  statusCode?: number;
}

/**
 * Server Action para obtener vehículos del usuario autenticado con soporte de paginación
 *
 * Obtiene vehículos del usuario con sus deudas asociadas usando paginación.
 * Los resultados se cachean automáticamente para mejorar el rendimiento.
 * Maneja renovación automática de vigencias expiradas (SOAT y Técnico-mecánica).
 *
 * Ventajas de usar Server Action:
 * - Se ejecuta en el servidor (más seguro)
 * - Cachea resultados para mejorar rendimiento
 * - Usa cookies HttpOnly del backend automáticamente (withCredentials: true)
 * - No expone detalles de error al cliente
 * - Renueva automáticamente vigencias expiradas
 *
 * @param params - Parámetros opcionales de paginación (page, limit)
 * @returns Resultado de la operación con los vehículos del usuario si es exitoso
 *
 * @example
 * ```typescript
 * "use client";
 *
 * import { getUserVehiclesAction } from "@/actions/vehicles/get-user-vehicles.action";
 *
 * // Cargar primera página (4 vehículos por defecto)
 * const result = await getUserVehiclesAction({ page: 1, limit: 4 });
 *
 * if (result.success && result.data) {
 *   console.log(`Tienes ${result.data.data.vehicles.length} vehículos en esta página`);
 *   console.log(`Hay más páginas: ${result.data.data.pagination?.hasNext}`);
 * }
 * ```
 */
export const getUserVehiclesAction = cache(
  async (params?: GetUserVehiclesParams): Promise<GetUserVehiclesActionResult> => {
    try {
      // Las cookies HttpOnly (access_token, refresh_token) se envían automáticamente
      // con totalBackendFetcher que tiene withCredentials: true
      // El backend validará las cookies automáticamente
      const response = await getUserVehiclesUseCase(totalBackendFetcher, params);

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
      let errorMessage = 'Error al obtener los vehículos del usuario';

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
);
