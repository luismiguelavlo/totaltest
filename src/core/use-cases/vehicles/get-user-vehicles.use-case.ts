import { HttpAdapter } from '@/config/http/http.adapter';
import { UserVehiclesResponse, UserVehicle } from '@/core/entities/vehicle.entity';
import { AppError, AuthenticationError, RequestCancelledError, isAxiosHttpError } from '@/core/types/error.types';
import { UserVehiclesResponseDTO } from '@/infraestructure/interfaces/vehicles-me-response.interface';
import { mapUserVehiclesResponseDTOToEntity } from '@/infraestructure/mappers/vehicles-me.mappers';
import { findExpiredDebtToRenew, calculateRenewalDate } from '@/utils/validities';
import { addSoatExpirationUseCase } from './add-soat-expiration.use-case';
import { addTechnicalInspectionExpirationUseCase } from './add-technical-inspection-expiration.use-case';
import { logger } from '@/utils/logger';
import { logAuthError, logErrorToExternalService } from '@/utils/error-logger';
import axios from 'axios';

// Cache para evitar múltiples llamadas simultáneas al mismo endpoint
let cachedPromise: Promise<UserVehiclesResponse> | null = null;

// Cache de renovaciones recientes para evitar renovaciones duplicadas (última hora)
const recentRenewals = new Map<string, number>();

/**
 * Verifica si una renovación ya se hizo recientemente
 */
const shouldRenew = (vehicleId: string, debtType: string): boolean => {
  const key = `${vehicleId}-${debtType}`;
  const lastRenewal = recentRenewals.get(key);
  const now = Date.now();

  if (lastRenewal && now - lastRenewal < 3600000) {
    // 1 hora
    return false; // Ya se renovó recientemente
  }

  recentRenewals.set(key, now);
  return true;
};

/**
 * Renueva automáticamente una vigencia expirada
 */
const renewExpiredValidity = async (
  vehicle: UserVehicle,
  debtType: 'SOAT' | 'TECNICOMECANICO',
  fetcher: HttpAdapter
): Promise<boolean> => {
  // Verificar si ya se renovó recientemente
  if (!shouldRenew(vehicle.id, debtType)) {
    return false;
  }

  // 1. Encontrar debt expirado a renovar
  const expiredDebt = findExpiredDebtToRenew(vehicle.debts, debtType);

  if (!expiredDebt?.endDate) {
    return false; // No hay debt expirado para renovar
  }

  // 2. Calcular nueva fecha
  let newDate: string;
  try {
    newDate = calculateRenewalDate(expiredDebt.endDate);
  } catch (error) {
    logger.error('Error al calcular fecha de renovación de vigencia', error, {
      component: 'get-user-vehicles.use-case',
      action: 'renewExpiredValidity',
      vehicleId: vehicle.id,
      plate: vehicle.plate,
      debtType,
      endDate: expiredDebt.endDate,
    });
    return false;
  }

  // 3. Llamar al endpoint correspondiente
  try {
    if (debtType === 'SOAT') {
      await addSoatExpirationUseCase(fetcher, {
        plate: vehicle.plate,
        date: newDate,
      });
    } else {
      await addTechnicalInspectionExpirationUseCase(fetcher, {
        plate: vehicle.plate,
        date: newDate,
      });
    }

    return true;
  } catch (error) {
    logger.error('Error al actualizar fecha de renovación de vigencia', error, {
      component: 'get-user-vehicles.use-case',
      action: 'renewExpiredValidity',
      vehicleId: vehicle.id,
      plate: vehicle.plate,
      debtType,
      newDate,
    });
    return false;
  }
};

// Helper: Procesar renovaciones de vigencias para un vehículo
const processVehicleRenewals = (vehicle: UserVehicle, fetcher: HttpAdapter): Promise<boolean>[] => {
  const renewalPromises: Promise<boolean>[] = [];

  const soatDebt = findExpiredDebtToRenew(vehicle.debts, 'SOAT');
  if (soatDebt) {
    renewalPromises.push(renewExpiredValidity(vehicle, 'SOAT', fetcher).catch(() => false));
  }

  const techDebt = findExpiredDebtToRenew(vehicle.debts, 'TECNICOMECANICO');
  if (techDebt) {
    renewalPromises.push(renewExpiredValidity(vehicle, 'TECNICOMECANICO', fetcher).catch(() => false));
  }

  return renewalPromises;
};

// Helper: Verificar si hay renovaciones exitosas
const hasSuccessfulRenewals = (renewalResults: PromiseSettledResult<boolean>[]): boolean => {
  return renewalResults.some((result) => result.status === 'fulfilled' && result.value === true);
};

// Helper: Recargar vehículos después de renovaciones
const reloadVehiclesAfterRenewals = async (
  fetcher: HttpAdapter,
  params?: GetUserVehiclesParams
): Promise<UserVehiclesResponse> => {
  const page = params?.page ?? 1;
  const limit = params?.limit ?? 4;
  const searchParams = new URLSearchParams();
  searchParams.set('page', page.toString());
  searchParams.set('limit', limit.toString());
  const endpoint = `/vehicles/me?${searchParams.toString()}`;

  const updatedDto = await fetcher.get<UserVehiclesResponseDTO>(endpoint);

  return mapUserVehiclesResponseDTOToEntity(updatedDto);
};

// Helper: Manejar errores de obtención de vehículos
const handleGetVehiclesError = (error: unknown): never => {
  if (axios.isCancel(error)) {
    throw new RequestCancelledError();
  }

  if (isAxiosHttpError(error) && error.response?.status === 401) {
    throw new AuthenticationError();
  }

  logErrorToExternalService(
    error,
    'handleGetVehiclesError',
    'handleGetVehiclesError',
    'Error al obtener vehículos [flat 41]'
  );

  const errorMessage = isAxiosHttpError(error)
    ? error.response?.data?.message ?? 'Error desconocido'
    : 'Error desconocido';
  const statusCode = isAxiosHttpError(error) ? error.response?.status ?? 500 : 500;

  throw new AppError(errorMessage, statusCode);
};

/**
 * Parámetros opcionales para paginación
 */
export interface GetUserVehiclesParams {
  page?: number;
  limit?: number;
}

/**
 * Caso de uso para obtener vehículos del usuario autenticado con soporte de paginación.
 *
 * Realiza una petición GET al endpoint `/vehicles/me` para obtener
 * vehículos pertenecientes al usuario autenticado, incluyendo
 * sus deudas asociadas, departamento y municipio.
 *
 * @param fetcher - Adaptador HTTP para realizar peticiones
 * @param params - Parámetros opcionales de paginación (page, limit)
 * @returns Promise que resuelve con la respuesta completa incluyendo los vehículos y metadata de paginación
 * @throws Error si la petición falla o hay un error de red
 *
 * @public
 * @example
 * ```ts
 * import { totalBackendFetcher } from "@/config/total_backend.adapter";
 * import { getUserVehiclesUseCase } from "@/core/use-cases/vehicles/get-user-vehicles.use-case";
 *
 * try {
 *   // Cargar primera página (4 vehículos por defecto)
 *   const response = await getUserVehiclesUseCase(totalBackendFetcher, { page: 1, limit: 4 });
 *   console.log(response.data.vehicles); // Array de vehículos del usuario
 *   console.log(response.data.pagination?.hasNext); // true si hay más páginas
 * } catch (error) {
 *   console.error("Error al obtener vehículos:", error);
 * }
 * ```
 */
export const getUserVehiclesUseCase = async (
  fetcher: HttpAdapter,
  params?: GetUserVehiclesParams
): Promise<UserVehiclesResponse> => {
  if (cachedPromise) {
    return cachedPromise;
  }

  cachedPromise = (async () => {
    try {
      // Construir URL con parámetros de paginación
      const page = params?.page ?? 1;
      const limit = params?.limit ?? 4; // Default según documentación de la API
      const searchParams = new URLSearchParams();
      searchParams.set('page', page.toString());
      searchParams.set('limit', limit.toString());
      const endpoint = `/vehicles/me?${searchParams.toString()}`;

      const dto = await fetcher.get<UserVehiclesResponseDTO>(endpoint);

      const result = mapUserVehiclesResponseDTOToEntity(dto);

      const renewalPromises = result.data.vehicles.flatMap((vehicle) => processVehicleRenewals(vehicle, fetcher));

      const renewalResults = await Promise.allSettled(renewalPromises);
      const hasRenewals = hasSuccessfulRenewals(renewalResults);

      if (hasRenewals) {
        const updatedResult = await reloadVehiclesAfterRenewals(fetcher, params);
        cachedPromise = null;
        return updatedResult;
      }

      cachedPromise = null;
      return result;
    } catch (error: unknown) {
      cachedPromise = null;

      // Construir endpoint para logging
      const page = params?.page ?? 1;
      const limit = params?.limit ?? 4;
      const searchParams = new URLSearchParams();
      searchParams.set('page', page.toString());
      searchParams.set('limit', limit.toString());
      const endpoint = `/vehicles/me?${searchParams.toString()}`;

      // Loggear error antes de lanzarlo
      logAuthError(error, {
        component: 'getUserVehiclesUseCase',
        action: 'getUserVehicles',
        endpoint,
        method: 'GET',
        page: page.toString(),
        limit: limit.toString(),
      });

      // handleGetVehiclesError siempre lanza un error, por lo que este código nunca se alcanza
      return handleGetVehiclesError(error);
    }
  })();

  return cachedPromise;
};
