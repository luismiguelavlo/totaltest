/**
 * Caso de uso: Obtener pagos del usuario
 *
 * Este caso de uso obtiene todos los pagos realizados por el usuario autenticado,
 * con información de vehículos asociados.
 *
 * @module UseCases
 * @public
 */

import { HttpAdapter } from '@/config/http/http.adapter';
import { UserPayments } from '@/core/entities/payment.entity';
import { AppError, AuthenticationError, RequestCancelledError, isAxiosHttpError } from '@/core/types/error.types';
import { GetUserPaymentsResponseDTO } from '@/infraestructure/interfaces/payment-response.interface';
import { mapGetUserPaymentsDTOToEntity } from '@/infraestructure/mappers/payment.mappers';
import { logErrorToExternalService } from '@/utils/error-logger';
import axios from 'axios';

/**
 * Input para obtener pagos del usuario
 *
 * @public
 */
export interface GetUserPaymentsInput {
  /** ID del vehículo para filtrar (opcional) */
  vehicleId?: string;
  /** Placa del vehículo para filtrar (case-insensitive partial match) (opcional) */
  plate?: string;
  /** Número de página (opcional, default: 1) */
  page?: number;
  /** Límite de resultados por página (opcional, default: 4) */
  limit?: number;
}

/**
 * Obtiene todos los pagos del usuario autenticado
 *
 * Realiza una petición GET al endpoint `/user-payments` para obtener
 * todos los pagos realizados por el usuario autenticado.
 *
 * @param fetcher - Adapter HTTP inyectado (cumple con `HttpAdapter`)
 * @param input - Parámetros opcionales (vehicleId para filtrar)
 * @returns Entidad `UserPayments` con pagos, agrupación por vehículo y resumen
 * @throws {Error} Cuando la petición falla o hay un error de red
 *
 * @example
 * ```typescript
 * import { totalBackendFetcher } from '@/config/total_backend.adapter';
 * import { getUserPaymentsUseCase } from '@/core/use-cases/payments/get-user-payments.use-case';
 *
 * try {
 *   // Obtener todos los pagos
 *   const userPayments = await getUserPaymentsUseCase(totalBackendFetcher);
 *   console.log(`Total pagos: ${userPayments.summary.totalPayments}`);
 *
 *   // Obtener pagos de un vehículo específico
 *   const vehiclePayments = await getUserPaymentsUseCase(totalBackendFetcher, {
 *     vehicleId: "b2c3d4e5-2345-6789-01bc-def123456789"
 *   });
 *   console.log(`Pagos del vehículo: ${vehiclePayments.payments.length}`);
 * } catch (error) {
 *   console.error("Error al obtener pagos:", error);
 * }
 * ```
 *
 * @remarks
 * Este endpoint REQUIERE autenticación (via authMiddleware - HTTP-only cookie).
 * Retorna pagos en formato plano (payments) y agrupados por vehículo (groupedByVehicle).
 * Incluye un resumen con estadísticas totales.
 */
export const getUserPaymentsUseCase = async (
  fetcher: HttpAdapter,
  input?: GetUserPaymentsInput
): Promise<UserPayments> => {
  try {
    // Construir URL con query params
    const searchParams = new URLSearchParams();

    if (input?.vehicleId) {
      searchParams.append('vehicleId', input.vehicleId);
    }
    if (input?.plate) {
      searchParams.append('plate', input.plate);
    }
    if (input?.page) {
      searchParams.append('page', input.page.toString());
    }
    if (input?.limit) {
      searchParams.append('limit', input.limit.toString());
    }

    // Construir la URL final con query params
    const queryString = searchParams.toString();
    const finalUrl = queryString ? `/user-payments?${queryString}` : '/user-payments';

    const dto = await fetcher.get<GetUserPaymentsResponseDTO>(finalUrl);
    return mapGetUserPaymentsDTOToEntity(dto);
  } catch (error: unknown) {
    if (axios.isCancel(error)) {
      throw new RequestCancelledError();
    }

    if (isAxiosHttpError(error) && error.response?.status === 401) {
      throw new AuthenticationError();
    }

    logErrorToExternalService(
      error,
      'getUserPaymentsUseCase',
      'getUserPayments',
      'Error al obtener los pagos del usuario [flat 33]'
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
};

