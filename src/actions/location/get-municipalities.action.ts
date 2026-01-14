'use server';

import { cache } from 'react';
import { getMunicipalitiesUseCase } from '@/core/use-cases/location/get-municipalities.use-case';
import { totalBackendFetcher } from '@/config/total_backend.adapter';
import { Municipality } from '@/core/entities/location.entity';
import { getErrorStatus, getErrorMessage, isAxiosHttpError } from '@/core/types/error.types';

/**
 * Resultado de la Server Action para obtener municipios
 */
export interface GetMunicipalitiesActionResult {
  success: boolean;
  data?: Municipality[];
  error?: string;
  statusCode?: number;
}

/**
 * Server Action para obtener todos los municipios de un departamento
 * 
 * Obtiene todos los municipios pertenecientes a un departamento específico.
 * Los resultados se cachean automáticamente por departmentId para mejorar el rendimiento.
 * 
 * Ventajas de usar Server Action:
 * - Se ejecuta en el servidor (más seguro)
 * - Cachea resultados por departmentId para mejorar rendimiento
 * - No expone detalles de error al cliente
 * 
 * @param departmentId - ID del departamento
 * @returns Resultado de la operación con los municipios si es exitoso
 * 
 * @example
 * ```typescript
 * "use client";
 * 
 * import { getMunicipalitiesAction } from "@/actions/location/get-municipalities.action";
 * 
 * const result = await getMunicipalitiesAction(28);
 * 
 * if (result.success && result.data) {
 *   console.log(`Hay ${result.data.length} municipios en el departamento`);
 * }
 * ```
 */
export const getMunicipalitiesAction = cache(
  async (departmentId: number): Promise<GetMunicipalitiesActionResult> => {
    try {
      // Validar que departmentId esté presente
      if (!departmentId || departmentId <= 0) {
        return {
          success: false,
          error: 'El departmentId es requerido y debe ser mayor a 0',
          statusCode: 400,
        };
      }

      // Ejecutar use case (reutiliza lógica existente)
      const municipalities = await getMunicipalitiesUseCase(totalBackendFetcher, departmentId);
      
      return {
        success: true,
        data: municipalities,
      };
    } catch (error: unknown) {
      // Preservar estructura de errores del backend para UI
      const statusCode = getErrorStatus(error);
      const backendMessage = isAxiosHttpError(error)
        ? error.response?.data?.message ?? error.response?.data?.status?.message
        : undefined;

      // Extraer mensaje de error
      let errorMessage = 'Error al obtener los municipios';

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


