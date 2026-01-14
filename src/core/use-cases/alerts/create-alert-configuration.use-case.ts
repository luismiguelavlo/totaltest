/**
 * Caso de uso: Crear configuración de alerta
 *
 * Este caso de uso crea una nueva configuración de alerta.
 * Soporta tres modos:
 * 1. Crear para un reminder específico (reminderId)
 * 2. Crear para todas las deudas vehiculares (type: "vehicles")
 * 3. Crear para todos los recordatorios de inmuebles (type: "immovables")
 *
 * @module UseCases
 * @public
 */

import { HttpAdapter } from '@/config/http/http.adapter';
import { AlertConfiguration, CreateAlertConfigurationInput } from '@/core/entities/alert.entity';
import { AppError, AuthenticationError, ValidationError, RequestCancelledError, isAxiosHttpError } from '@/core/types/error.types';
import {
  CreateAlertConfigurationRequestDTO,
  CreateAlertConfigurationResponseDTO,
} from '@/infraestructure/interfaces/alert-response.interface';
import {
  mapCreateAlertConfigurationDTOToEntity,
  mapCreateBulkAlertConfigurationDTOToEntities,
} from '@/infraestructure/mappers/alert.mappers';
import { logErrorToExternalService } from '@/utils/error-logger';
import axios from 'axios';

/**
 * Resultado de creación de alerta (puede ser individual o masiva)
 */
export interface CreateAlertConfigurationResult {
  /** Configuración creada (en modo individual) */
  configuration?: AlertConfiguration;
  /** Resultado masivo (en modo bulk) */
  bulkResult?: {
    count: number;
    type: "vehicles" | "immovables";
    configurations: AlertConfiguration[];
  };
}

/**
 * Construye el cuerpo de la petición para crear una configuración de alerta
 */
const buildRequestBody = (input: CreateAlertConfigurationInput): CreateAlertConfigurationRequestDTO => {
  const requestBody: CreateAlertConfigurationRequestDTO = {
    alertTimeId: input.alertTimeId,
    notificationChannels: input.notificationChannels ?? ["wpp"],
  };

  if (input.reminderId) {
    requestBody.reminderId = input.reminderId;
  } else if (input.type) {
    requestBody.type = input.type;
  }

  return requestBody;
};

/**
 * Procesa la respuesta del servidor y retorna el resultado apropiado
 */
const processResponse = (dto: CreateAlertConfigurationResponseDTO): CreateAlertConfigurationResult => {
  const bulkResult = mapCreateBulkAlertConfigurationDTOToEntities(dto);
  if (bulkResult) {
    return { bulkResult };
  }

  const configuration = mapCreateAlertConfigurationDTOToEntity(dto);
  return { configuration };
};

/**
 * Maneja errores HTTP específicos (401, 400)
 */
const handleHttpErrors = (error: unknown): void => {
  if (isAxiosHttpError(error) && error.response?.status === 401) {
    throw new AuthenticationError();
  }

  if (isAxiosHttpError(error) && error.response?.status === 400) {
    const validationErrors = error.response?.data?.errors;
    const message = error.response?.data?.message ?? 'Error de validación';
    throw new ValidationError(message, validationErrors);
  }
  // Si no es un error HTTP específico, no hace nada (deja que handleGenericError lo maneje)
};

/**
 * Maneja errores genéricos y construye un AppError
 */
const handleGenericError = (error: unknown): never => {

  // Enviar error al endpoint de logging externo (fire-and-forget)
  logErrorToExternalService(
    error,
    'CreateAlertConfigurationUseCase',
    'createAlertConfiguration',
    'Error al crear configuración de alerta [flat 6]'
  );

  const message = isAxiosHttpError(error)
    ? error.response?.data?.message ?? 'Error desconocido'
    : 'Error desconocido';

  const status = isAxiosHttpError(error)
    ? error.response?.status ?? 500
    : 500;

  throw new AppError(message, status);
};

/**
 * Crea una nueva configuración de alerta
 *
 * Realiza una petición POST al endpoint `/api/alerts/configurations` para crear
 * una nueva configuración de alerta. Soporta creación individual o masiva.
 *
 * @param fetcher - Adapter HTTP inyectado (cumple con `HttpAdapter`)
 * @param input - Datos para crear la configuración de alerta
 * @returns Resultado con configuración individual o resultado masivo
 * @throws {Error} Cuando la petición falla, el reminder no existe, o el alert time no existe
 *
 * @example
 * ```typescript
 * import { totalBackendFetcher } from '@/config/total_backend.adapter';
 * import { createAlertConfigurationUseCase } from '@/core/use-cases/alerts/create-alert-configuration.use-case';
 *
 * // Mode 1: Single reminder
 * try {
 *   const result = await createAlertConfigurationUseCase(totalBackendFetcher, {
 *     reminderId: "625a2ac2-ffcf-48a2-aca3-248b3eb05795",
 *     alertTimeId: "a1b2c3d4-1234-5678-90ab-cdef12345678",
 *     notificationChannels: ["email", "sms"]
 *   });
 *   console.log(result.configuration?.id);
 * } catch (error) {
 *   console.error("Error al crear configuración:", error);
 * }
 *
 * // Mode 2: All vehicles
 * try {
 *   const result = await createAlertConfigurationUseCase(totalBackendFetcher, {
 *     alertTimeId: "a1b2c3d4-1234-5678-90ab-cdef12345678",
 *     type: "vehicles",
 *     notificationChannels: ["wpp"]
 *   });
 *   console.log(`Creadas ${result.bulkResult?.count} configuraciones para vehículos`);
 * } catch (error) {
 *   console.error("Error al crear configuraciones:", error);
 * }
 *
 * // Mode 3: All immovables
 * try {
 *   const result = await createAlertConfigurationUseCase(totalBackendFetcher, {
 *     alertTimeId: "b2c3d4e5-2345-6789-01bc-def234567890",
 *     type: "immovables",
 *     notificationChannels: ["email", "sms"]
 *   });
 *   console.log(`Creadas ${result.bulkResult?.count} configuraciones para inmuebles`);
 * } catch (error) {
 *   console.error("Error al crear configuraciones:", error);
 * }
 * ```
 *
 * @remarks
 * Este endpoint requiere autenticación.
 * reminderId y type son mutuamente excluyentes (no se pueden usar ambos).
 * Si ya existe una configuración para el mismo reminder y alertTime, retornará error 400.
 */
export const createAlertConfigurationUseCase = async (
  fetcher: HttpAdapter,
  input: CreateAlertConfigurationInput
): Promise<CreateAlertConfigurationResult> => {
  try {
    const requestBody = buildRequestBody(input);

    const dto = await fetcher.post<CreateAlertConfigurationResponseDTO>(
      '/alerts/configurations',
      requestBody as unknown as Record<string, unknown>
    );

    return processResponse(dto);
  } catch (error: unknown) {
    if (axios.isCancel(error)) {
      throw new RequestCancelledError();
    }

    handleHttpErrors(error);
    // handleGenericError siempre lanza un error, por lo que este código nunca se alcanza
    return handleGenericError(error);
  }
};


