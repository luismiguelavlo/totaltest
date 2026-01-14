'use server';

// Nota: maxDuration no se puede exportar aquí porque este archivo se importa
// desde Client Components (useSearch.ts), lo que causa un error del bundler.
// Esta Server Action usará el timeout por defecto de Next.js (10 segundos).
// Las otras Server Actions en vehicles/ y search/ sí tienen maxDuration = 60 configurado.

import { totalTransitoApiFetcher } from '@/config/total-transito-api.adapter';
import { getErrorStatus, getErrorMessage, isAxiosHttpError } from '@/core/types/error.types';
import { searchTransitDebtUseCase, TransitDebtEntity } from '@/core/use-cases/transit/search-transit-debt.use-case';

export interface SearchTransitDebtActionInput {
  plate: string;
  municipio: string;
}

export interface SearchTransitDebtActionResult {
  success: boolean;
  data?: TransitDebtEntity;
  error?: string;
  statusCode?: number;
}

/**
 * Server Action para consultar deuda de tránsito por placa y municipio.
 *
 * Envuelve el use case de dominio y maneja validaciones simples y
 * normalización de errores para la UI.
 */
export async function searchTransitDebtAction(
  input: SearchTransitDebtActionInput
): Promise<SearchTransitDebtActionResult> {
  try {
    const plate = input.plate?.trim();
    const municipio = input.municipio?.trim();

    if (!plate) {
      return {
        success: false,
        error: 'La placa es requerida',
        statusCode: 400,
      };
    }

    if (!municipio) {
      return {
        success: false,
        error: 'El municipio es requerido',
        statusCode: 400,
      };
    }

    const entity = await searchTransitDebtUseCase({
      fetcher: totalTransitoApiFetcher,
      plate,
      municipio,
    });

    // Validar si la respuesta del API indica que no fue exitoso
    if (entity.raw.exitoso === false) {
      return {
        success: false,
        error: 'No se encontró información para la placa ingresada',
        statusCode: 404,
      };
    }

    return {
      success: true,
      data: entity,
    };
  } catch (error: unknown) {
    const statusCode = getErrorStatus(error);
    const backendMessage = isAxiosHttpError(error)
      ? error.response?.data?.message ?? error.response?.data?.status?.message
      : undefined;

    const errorMessage = backendMessage ?? getErrorMessage(error, 'Error al consultar deuda de tránsito');

    return {
      success: false,
      error: errorMessage,
      statusCode,
    };
  }
}
