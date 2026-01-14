/**
 * Caso de uso: Obtener alert time configurado por el usuario
 *
 * Este caso de uso obtiene el alert time que el usuario autenticado ha configurado
 * para sus alertas. Como los usuarios configuran el mismo alert time para todos sus
 * recordatorios, este endpoint retorna la información completa del alert time desde
 * cualquiera de las configuraciones de alerta del usuario.
 *
 * @module UseCases
 * @public
 */

import { HttpAdapter } from '@/config/http/http.adapter';
import { AlertTime, UserAlertTypesStatus } from '@/core/entities/alert.entity';
import { AppError, AuthenticationError, RequestCancelledError, isAxiosHttpError } from '@/core/types/error.types';
import { GetUserAlertTimeResponseDTO } from '@/infraestructure/interfaces/alert-response.interface';
import { mapGetUserAlertTimeDTOToEntity, mapGetUserAlertTypesStatus } from '@/infraestructure/mappers/alert.mappers';
import { logErrorToExternalService } from '@/utils/error-logger';
import axios from 'axios';

// Cache para evitar múltiples llamadas simultáneas al mismo endpoint
let cachedPromise: Promise<GetUserAlertTimeResponseDTO> | null = null;

/**
 * Obtiene el alert time configurado por el usuario autenticado
 *
 * Realiza una petición GET al endpoint `/api/alerts/configurations/user/alert-time`
 * para obtener el alert time configurado por el usuario autenticado.
 *
 * @param fetcher - Adapter HTTP inyectado (cumple con `HttpAdapter`)
 * @returns Entidad `AlertTime` con la información del alert time configurado, o `null` si el usuario no tiene alertas configuradas
 * @throws {Error} Cuando la petición falla o se produce un error de red
 *
 * @example
 * ```typescript
 * import { totalBackendFetcher } from '@/config/total_backend.adapter';
 * import { getUserAlertTimeUseCase } from '@/core/use-cases/alerts/get-user-alert-time.use-case';
 *
 * try {
 *   const alertTime = await getUserAlertTimeUseCase(totalBackendFetcher);
 *   if (alertTime) {
 *     console.log(alertTime.name); // "7 días antes"
 *     console.log(alertTime.daysBefore); // 7
 *   } else {
 *     console.log("El usuario no tiene alertas configuradas");
 *   }
 * } catch (error) {
 *   console.error("Error al obtener alert time del usuario:", error);
 * }
 * ```
 *
 * @remarks
 * Este endpoint REQUIERE autenticación (via authMiddleware - HTTP-only cookie).
 * Retorna `null` si el usuario no tiene ninguna configuración de alerta.
 * Si el usuario tiene alertas de diferentes tipos, retorna el alertTime de la primera configuración.
 */
export const getUserAlertTimeUseCase = async (
  fetcher: HttpAdapter
): Promise<AlertTime | null> => {
  const dto = await fetchUserAlertConfigurationsDTO(fetcher);
  return mapGetUserAlertTimeDTOToEntity(dto);
};

/**
 * Obtiene las configuraciones de alerta del usuario (función interna compartida)
 * Esta función hace una sola llamada al endpoint y retorna el DTO sin procesar
 * Usa un caché para evitar múltiples llamadas simultáneas
 *
 * @param fetcher - Adapter HTTP inyectado (cumple con `HttpAdapter`)
 * @returns DTO de respuesta del endpoint
 * @throws {Error} Cuando la petición falla o se produce un error de red
 */
const fetchUserAlertConfigurationsDTO = async (
  fetcher: HttpAdapter
): Promise<GetUserAlertTimeResponseDTO> => {
  // Si ya hay una llamada en curso, reutilizar la misma promesa
  if (cachedPromise) {
    return cachedPromise;
  }

  // Crear nueva promesa y cachearla
  cachedPromise = (async () => {
    try {
      // Usar solo el endpoint que retorna el alert time del usuario
      const result = await fetcher.get<GetUserAlertTimeResponseDTO>('/alerts/configurations/user/alert-time');
      // Limpiar el caché después de completar exitosamente
      cachedPromise = null;
      return result;
    } catch (error: unknown) {
      // Limpiar el caché en caso de error
      cachedPromise = null;

      if (axios.isCancel(error)) {
        throw new RequestCancelledError();
      }

      if (isAxiosHttpError(error) && error.response?.status === 401) {
        throw new AuthenticationError();
      }

      logErrorToExternalService(
        error,
        'FetchUserAlertConfigurationsDTO',
        'fetchUserAlertConfigurationsDTO',
        'Error al obtener las configuraciones de alerta del usuario [flat 9]'
      );

      throw new AppError(
        isAxiosHttpError(error)
          ? error.response?.data?.message ?? 'Error desconocido'
          : 'Error desconocido',
        isAxiosHttpError(error)
          ? error.response?.status ?? 500
          : 500
      );
    }
  })();

  return cachedPromise;
};

/**
 * Obtiene información sobre qué tipos de alertas tiene configuradas el usuario
 *
 * Realiza una petición GET al endpoint `/api/alerts/configurations/user/alert-time`
 * para obtener las configuraciones de alerta del usuario autenticado y determinar
 * qué tipos (vehicles, immovables) tiene configurados.
 *
 * @param fetcher - Adapter HTTP inyectado (cumple con `HttpAdapter`)
 * @returns Información sobre qué tipos de alertas tiene el usuario
 * @throws {Error} Cuando la petición falla o se produce un error de red
 *
 * @example
 * ```typescript
 * import { totalBackendFetcher } from '@/config/total_backend.adapter';
 * import { getUserAlertTypesStatusUseCase } from '@/core/use-cases/alerts/get-user-alert-time.use-case';
 *
 * try {
 *   const status = await getUserAlertTypesStatusUseCase(totalBackendFetcher);
 *   console.log(status.hasVehicles); // true/false
 *   console.log(status.hasImmovables); // true/false
 * } catch (error) {
 *   console.error("Error al obtener estado de alertas:", error);
 * }
 * ```
 */
export const getUserAlertTypesStatusUseCase = async (
  fetcher: HttpAdapter
): Promise<UserAlertTypesStatus> => {
  const dto = await fetchUserAlertConfigurationsDTO(fetcher);
  return mapGetUserAlertTypesStatus(dto);
};


