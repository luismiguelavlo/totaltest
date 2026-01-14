/**
 * Caso de uso: Obtener calendario de pagos de vehículos
 *
 * Este caso de uso obtiene el calendario de pagos para todos los vehículos
 * del usuario autenticado, agrupado por fecha y luego por vehículo (placa).
 *
 * @module UseCases
 * @public
 */

import { HttpAdapter } from '@/config/http/http.adapter';
import { PaymentCalendar } from '@/core/entities/payment-calendar.entity';
import { AppError, AuthenticationError, RequestCancelledError, isAxiosHttpError } from '@/core/types/error.types';
import { GetPaymentCalendarResponseDTO } from '@/infraestructure/interfaces/payment-calendar-response.interface';
import { mapGetPaymentCalendarDTOToEntity } from '@/infraestructure/mappers/payment-calendar.mappers';
import { logErrorToExternalService } from '@/utils/error-logger';
import axios from 'axios';

/**
 * Obtiene el calendario de pagos para todos los vehículos del usuario autenticado
 *
 * Realiza una petición GET al endpoint `/api/vehicles/payment-calendar` para obtener
 * el calendario de pagos agrupado por fecha y vehículo.
 *
 * El calendario incluye recordatorios para:
 * - SOAT: Desde vehicles_debts (solo no pagados)
 * - TECNICOMECANICO: Desde vehicles_debts (solo no pagados)
 * - IMPUESTO_DEPARTAMENTAL: Desde SCI API calendar
 * - TRANSPORTE_MUNICIPAL: Siempre 31 de diciembre del año actual
 *
 * @param fetcher - Adapter HTTP inyectado (cumple con `HttpAdapter`)
 * @returns Entidad `PaymentCalendar` con calendario agrupado por fecha y resumen
 * @throws {Error} Cuando la petición falla o hay un error de red
 *
 * @example
 * ```typescript
 * import { totalBackendFetcher } from '@/config/total_backend.adapter';
 * import { getPaymentCalendarUseCase } from '@/core/use-cases/vehicles/get-payment-calendar.use-case';
 *
 * try {
 *   const paymentCalendar = await getPaymentCalendarUseCase(totalBackendFetcher);
 *   console.log(`Total recordatorios: ${paymentCalendar.summary.totalReminders}`);
 *   console.log(`Próximos: ${paymentCalendar.summary.upcomingReminders}`);
 *   console.log(`Vencidos: ${paymentCalendar.summary.overdueReminders}`);
 * } catch (error) {
 *   console.error("Error al obtener calendario de pagos:", error);
 * }
 * ```
 *
 * @remarks
 * Este endpoint REQUIERE autenticación (via authMiddleware - HTTP-only cookie).
 * Retorna recordatorios agrupados por fecha, luego por vehículo (placa).
 * Solo incluye recordatorios no pagados (hasPaid = false).
 * daysRemaining es negativo si el recordatorio está vencido.
 */
export const getPaymentCalendarUseCase = async (
  fetcher: HttpAdapter,
  month?: number
): Promise<PaymentCalendar> => {
  try {
    const options = month !== undefined ? { params: { month: month.toString() } } : undefined;
    const dto = await fetcher.get<GetPaymentCalendarResponseDTO>('/vehicles/payment-calendar', options);
    return mapGetPaymentCalendarDTOToEntity(dto);
  } catch (error: unknown) {
    if (axios.isCancel(error)) {
      throw new RequestCancelledError();
    }

    if (isAxiosHttpError(error) && error.response?.status === 401) {
      throw new AuthenticationError();
    }

    logErrorToExternalService(
      error,
      'getPaymentCalendarUseCase',
      'getPaymentCalendar',
      'Error al obtener calendario de pagos [flat 40]'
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

