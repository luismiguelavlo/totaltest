import { HttpAdapter } from '@/config/http/http.adapter';
import { CreateVehiclesBulkResponse, CreateVehicleInput } from '@/core/entities/vehicle.entity';
import {
  AppError,
  AuthenticationError,
  ValidationError,
  RequestCancelledError,
  isAxiosHttpError,
} from '@/core/types/error.types';
import { CreateVehiclesBulkResponseDTO } from '@/infraestructure/interfaces/vehicles-bulk-response.interface';
import {
  mapCreateVehiclesBulkInputToDTO,
  mapCreateVehiclesBulkResponseDTOToEntity,
} from '@/infraestructure/mappers/vehicles-bulk.mappers';
import { logAuthError, logErrorToExternalService } from '@/utils/error-logger';
import axios from 'axios';

/**
 * Valida que el array de vehículos sea válido
 */
const validateVehiclesInput = (vehicles: CreateVehicleInput[]): void => {
  if (!vehicles || vehicles.length === 0) {
    throw new Error('Debe proporcionar al menos un vehículo');
  }

  if (vehicles.length > 100) {
    throw new Error('No se pueden crear más de 100 vehículos a la vez');
  }
};

/**
 * Construye la URL completa para la petición
 */
const buildRequestUrl = (fetcher: HttpAdapter): string => {
  const baseURL = fetcher.getBaseURL?.() ?? 'N/A';
  const url = '/vehicles/bulk';
  return baseURL === 'N/A' ? url : `${baseURL}${url}`;
};

/**
 * Construye el objeto de log de error
 */
const buildErrorLog = (error: unknown, fullUrl: string) => {
  return {
    errorType: error instanceof Error ? error.constructor.name : typeof error,
    errorMessage: error instanceof Error ? error.message : String(error),
    isAxiosError: axios.isAxiosError(error),
    responseStatus: axios.isAxiosError(error) ? error.response?.status : undefined,
    responseData: axios.isAxiosError(error) ? error.response?.data : undefined,
    requestUrl: fullUrl,
    timestamp: new Date().toISOString(),
  };
};

/**
 * Procesa el error y lanza la excepción apropiada
 */
const processError = (error: unknown, fullUrl: string): never => {
  // Manejar cancelación de petición
  if (axios.isCancel(error)) {
    throw new RequestCancelledError();
  }

  // Manejar errores de autenticación
  if (isAxiosHttpError(error) && error.response?.status === 401) {
    throw new AuthenticationError();
  }

  // Manejar errores de validación
  if (isAxiosHttpError(error) && error.response?.status === 400) {
    const validationErrors = error.response?.data?.errors;
    const message = error.response?.data?.message ?? error.response?.data?.error ?? 'Error de validación';
    throw new ValidationError(message as string, validationErrors as string[]);
  }

  // Manejar errores genéricos
  if (isAxiosHttpError(error)) {
    logErrorToExternalService(
      error,
      'createVehiclesBulkUseCase',
      'createVehiclesBulk',
      'Error al crear vehículos en bulk [flat 38]'
    );
    // El backend puede devolver el mensaje en diferentes lugares:
    // 1. error.response.data.message
    // 2. error.response.data.status.message
    // 3. error.response.data.error
    const responseData = error.response?.data;
    const message = (responseData?.message ??
      responseData?.status?.message ??
      responseData?.error ??
      'Error desconocido') as string;
    const status = error.response?.status ?? 500;
    throw new AppError(message, status);
  }

  // Error desconocido
  throw new AppError('Error desconocido', 500);
};

/**
 * Caso de uso para crear múltiples vehículos en una sola petición.
 *
 * Realiza una petición POST al endpoint `/vehicles/bulk` para crear
 * múltiples vehículos asociados al usuario autenticado.
 *
 * @param fetcher - Adaptador HTTP para realizar peticiones
 * @param vehicles - Array de vehículos a crear (mínimo 1, máximo 100)
 * @returns Promise que resuelve con la respuesta completa incluyendo los vehículos creados
 * @throws Error si la petición falla o hay un error de red
 *
 * @public
 * @example
 * ```ts
 * import { totalBackendFetcher } from "@/config/total_backend.adapter";
 * import { createVehiclesBulkUseCase } from "@/core/use-cases/vehicles/create-vehicles-bulk.use-case";
 *
 * try {
 *   const response = await createVehiclesBulkUseCase(totalBackendFetcher, [
 *     {
 *       plate: "ABC123",
 *       model: 2020,
 *       Brand_name: "Toyota",
 *       line_name: "Corolla",
 *       vehicleType: "car"
 *     }
 *   ]);
 *   console.log(response.data.created); // Número de vehículos creados
 * } catch (error) {
 *   console.error("Error al crear vehículos:", error);
 * }
 * ```
 */
export const createVehiclesBulkUseCase = async (
  fetcher: HttpAdapter,
  vehicles: CreateVehicleInput[]
): Promise<CreateVehiclesBulkResponse> => {
  const fullUrl = buildRequestUrl(fetcher);

  try {
    validateVehiclesInput(vehicles);

    const requestDTO = mapCreateVehiclesBulkInputToDTO(vehicles);

    // Convertir a Record<string, unknown> para compatibilidad con HttpAdapter
    // Usamos cast doble (unknown primero) porque los tipos no se superponen directamente
    const dto = await fetcher.post<CreateVehiclesBulkResponseDTO>(
      '/vehicles/bulk',
      requestDTO as unknown as Record<string, unknown>
    );

    return mapCreateVehiclesBulkResponseDTOToEntity(dto);
  } catch (error: unknown) {
    // Loggear error antes de procesarlo
    logAuthError(error, {
      component: 'createVehiclesBulkUseCase',
      action: 'createVehiclesBulk',
      endpoint: '/vehicles/bulk',
      method: 'POST',
      vehiclesCount: vehicles.length.toString(),
    });

    processError(error, fullUrl);
    // Este return nunca se ejecutará porque processError siempre lanza
    // pero es necesario para satisfacer el tipo de retorno de TypeScript
    return {
      status: { code: 500, message: 'Error desconocido' },
      data: { vehicles: [], total: 0, created: 0 },
    };
  }
};
