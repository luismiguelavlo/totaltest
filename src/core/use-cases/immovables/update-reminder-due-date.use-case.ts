import { HttpAdapter } from '@/config/http/http.adapter';
import { Reminder, UpdateReminderDueDateInput } from '@/core/entities/immovable.entity';
import { AppError, AuthenticationError, ValidationError, RequestCancelledError, isAxiosHttpError } from '@/core/types/error.types';
import { UpdateReminderDueDateRequestDTO, UpdateReminderDueDateResponseDTO } from '@/infraestructure/interfaces/immovables-response.interface';
import { mapUpdateReminderDueDateDTOToEntity } from '@/infraestructure/mappers/immovables.mappers';
import axios from 'axios';
import { logErrorToExternalService } from '@/utils/error-logger';

/**
 * Caso de uso para actualizar la fecha de vencimiento (dueDate) de un reminder de una propiedad
 * 
 * @param fetcher - Adaptador HTTP para realizar peticiones
 * @param input - Input con el ID del reminder y la fecha en formato "dd-MM-yyyy"
 * @returns Promise que resuelve con el Reminder actualizado
 * @throws Error si la petición falla o los datos son inválidos
 * 
 * @example
 * ```typescript
 * const reminder = await updateReminderDueDateUseCase(
 *   totalBackendFetcher,
 *   { reminderId: "5aafcc45-be34-4c4c-9907-975ea5f2824b", dueDate: "31-12-2025" }
 * );
 * ```
 */
export const updateReminderDueDateUseCase = async (
  fetcher: HttpAdapter,
  input: UpdateReminderDueDateInput
): Promise<Reminder> => {
  try {
    const requestBody: UpdateReminderDueDateRequestDTO = {
      dueDate: input.dueDate,
    };

    const dto = await fetcher.patch<UpdateReminderDueDateResponseDTO>(
      `/immovables/reminders/${input.reminderId}`,
      requestBody as unknown as Record<string, unknown>
    );

    return mapUpdateReminderDueDateDTOToEntity(dto);
  } catch (error: unknown) {
    if (axios.isCancel(error)) {
      throw new RequestCancelledError();
    }

    if (isAxiosHttpError(error) && error.response?.status === 401) {
      throw new AuthenticationError();
    }

    if (isAxiosHttpError(error) && error.response?.status === 400) {
      const validationErrors = error.response?.data?.errors;
      const message = error.response?.data?.message ?? 'Error de validación';
      throw new ValidationError(message, validationErrors);
    }

    logErrorToExternalService(
      error,
      'updateReminderDueDateUseCase',
      'updateReminderDueDate',
      'Error al actualizar la fecha de vencimiento del reminder [flat 30]'
    )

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
