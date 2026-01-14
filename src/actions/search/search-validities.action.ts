'use server';

export const maxDuration = 60; // Timeout máximo de 60 segundos

import { searchValidity } from '@/core/use-cases/validities/search-validity.use-case';
import { totalSciApiFetcher } from '@/config/total-sci-api.adapter';
import { getTokenAction } from '@/actions/cart/get-token.action';
import { Validity } from '@/core/entities/validity.entity';
import { getErrorStatus, getErrorMessage, isAxiosHttpError } from '@/core/types/error.types';

/**
 * Resultado de la Server Action para buscar valididades
 */
export interface SearchValiditiesActionResult {
  success: boolean;
  data?: Validity;
  error?: string;
  statusCode?: number;
}

/**
 * Input para buscar valididades
 */
export interface SearchValiditiesInput {
  plateOrDni: string;
  idClient: string;
  idParametro: number;
}

/**
 * Server Action para buscar valididades de impuestos vehiculares
 *
 * Busca información de valididades de impuestos por placa o DNI.
 * Obtiene el token SCI automáticamente desde el servidor.
 *
 * Ventajas de usar Server Action:
 * - Se ejecuta en el servidor (más seguro)
 * - Obtiene token SCI automáticamente desde variables de entorno
 * - No expone detalles de error al cliente
 * - Validación de datos en el servidor
 *
 * @param input - Parámetros de búsqueda (plateOrDni, idClient, idParametro)
 * @returns Resultado de la operación con la información de valididades si es exitoso
 *
 * @example
 * ```typescript
 * "use client";
 *
 * import { searchValiditiesAction } from "@/actions/search/search-validities.action";
 *
 * const result = await searchValiditiesAction({
 *   plateOrDni: "ABC123",
 *   idClient: "1",
 *   idParametro: 1
 * });
 *
 * if (result.success && result.data) {
 *   console.log(`Total: ${result.data.calculateTotalAmount()}`);
 * }
 * ```
 */
export async function searchValiditiesAction(input: SearchValiditiesInput): Promise<SearchValiditiesActionResult> {
  try {
    // Validar input
    if (!input.plateOrDni?.trim()) {
      return {
        success: false,
        error: 'La placa o DNI es requerido',
        statusCode: 400,
      };
    }

    if (!input.idClient?.trim()) {
      return {
        success: false,
        error: 'El ID del cliente es requerido',
        statusCode: 400,
      };
    }

    if (!input.idParametro || input.idParametro <= 0) {
      return {
        success: false,
        error: 'El ID del parámetro debe ser mayor a 0',
        statusCode: 400,
      };
    }

    // Obtener token SCI automáticamente desde el servidor
    const tokenResult = await getTokenAction();

    if (!tokenResult.success || !tokenResult.data) {
      return {
        success: false,
        error: tokenResult.error ?? 'Error al obtener token de autenticación',
        statusCode: tokenResult.statusCode ?? 500,
      };
    }

    // Ejecutar use case (reutiliza lógica existente)
    const validity = await searchValidity({
      plateOrDni: input.plateOrDni.trim(),
      fetcher: totalSciApiFetcher,
      token: tokenResult.data,
      idClient: input.idClient,
      idParametro: input.idParametro,
    });

    return {
      success: true,
      data: validity,
    };
  } catch (error: unknown) {
    // Preservar estructura de errores del backend para UI
    const statusCode = getErrorStatus(error);
    const backendMessage = isAxiosHttpError(error)
      ? error.response?.data?.message ?? error.response?.data?.status?.message
      : undefined;

    // Extraer mensaje de error
    let errorMessage = 'Error al buscar valididades';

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
