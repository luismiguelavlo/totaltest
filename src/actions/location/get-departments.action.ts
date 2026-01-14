'use server';

import { cache } from 'react';
import { getDepartmentsUseCase } from '@/core/use-cases/location/get-departments.use-case';
import { totalBackendFetcher } from '@/config/total_backend.adapter';
import { Department } from '@/core/entities/location.entity';
import { getErrorStatus, getErrorMessage, isAxiosHttpError } from '@/core/types/error.types';

/**
 * Resultado de la Server Action para obtener departamentos
 */
export interface GetDepartmentsActionResult {
  success: boolean;
  data?: Department[];
  error?: string;
  statusCode?: number;
}

/**
 * Server Action para obtener todos los departamentos de Colombia
 * 
 * Obtiene todos los departamentos ordenados alfabéticamente.
 * Los resultados se cachean automáticamente para mejorar el rendimiento.
 * 
 * Ventajas de usar Server Action:
 * - Se ejecuta en el servidor (más seguro)
 * - Cachea resultados para mejorar rendimiento
 * - No expone detalles de error al cliente
 * 
 * @returns Resultado de la operación con los departamentos si es exitoso
 * 
 * @example
 * ```typescript
 * "use client";
 * 
 * import { getDepartmentsAction } from "@/actions/location/get-departments.action";
 * 
 * const result = await getDepartmentsAction();
 * 
 * if (result.success && result.data) {
 *   console.log(`Hay ${result.data.length} departamentos`);
 * }
 * ```
 */
export const getDepartmentsAction = cache(
  async (): Promise<GetDepartmentsActionResult> => {
    try {
      // Ejecutar use case (reutiliza lógica existente)
      const departments = await getDepartmentsUseCase(totalBackendFetcher);
      
      return {
        success: true,
        data: departments,
      };
    } catch (error: unknown) {
      // Preservar estructura de errores del backend para UI
      const statusCode = getErrorStatus(error);
      const backendMessage = isAxiosHttpError(error)
        ? error.response?.data?.message ?? error.response?.data?.status?.message
        : undefined;

      // Extraer mensaje de error
      let errorMessage = 'Error al obtener los departamentos';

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


