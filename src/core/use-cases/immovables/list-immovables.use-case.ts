import { HttpAdapter } from '@/config/http/http.adapter';
import { ImmovableWithReminders, Reminder } from '@/core/entities/immovable.entity';
import { AppError, AuthenticationError, RequestCancelledError, isAxiosHttpError } from '@/core/types/error.types';
import { ListImmovablesDTO } from '@/infraestructure/interfaces/immovables-response.interface';
import { mapListImmovablesDTOToEntities } from '@/infraestructure/mappers/immovables.mappers';
import { findExpiredReminderToRenew, calculateReminderRenewalDate } from '@/utils/validities';
import { updateReminderDueDateUseCase } from './update-reminder-due-date.use-case';
import { logger } from '@/utils/logger';
import axios from 'axios';
import { logErrorToExternalService } from '@/utils/error-logger';

// Cache para evitar múltiples llamadas simultáneas al mismo endpoint
let cachedPromise: Promise<ImmovableWithReminders[]> | null = null;

// Cache de renovaciones recientes para evitar renovaciones duplicadas (última hora)
const recentReminderRenewals = new Map<string, number>();

/**
 * Verifica si un reminder ya se renovó recientemente
 */
const shouldRenewReminder = (reminderId: string): boolean => {
  const lastRenewal = recentReminderRenewals.get(reminderId);
  const now = Date.now();

  if (lastRenewal && (now - lastRenewal) < 3600000) { // 1 hora
    return false; // Ya se renovó recientemente
  }

  recentReminderRenewals.set(reminderId, now);
  return true;
};

/**
 * Renueva automáticamente un reminder expirado
 */
const renewExpiredReminder = async (
  immovable: ImmovableWithReminders,
  reminder: Reminder,
  fetcher: HttpAdapter
): Promise<boolean> => {
  // Verificar si ya se renovó recientemente
  if (!shouldRenewReminder(reminder.id)) {
    return false;
  }

  if (!reminder.dueDate) {
    return false; // No hay fecha para renovar
  }

  // Obtener billingCycleDays del serviceType o usar default (30)
  const billingCycleDays = reminder.serviceType?.defaultBillingCycle ?? 30;

  // Calcular nueva fecha
  let newDate: string;
  try {
    newDate = calculateReminderRenewalDate(reminder.dueDate, billingCycleDays);
  } catch (error) {
    logger.error("Error al calcular fecha de renovación de reminder", error, {
      component: "list-immovables.use-case",
      action: "renewExpiredReminder",
      reminderId: reminder.id,
      immovableId: immovable.id,
    });
    return false;
  }

  // Llamar al endpoint de actualización
  try {
    await updateReminderDueDateUseCase(fetcher, {
      reminderId: reminder.id,
      dueDate: newDate
    });

    return true;
  } catch (error) {
    logger.error("Error al actualizar fecha de renovación de reminder", error, {
      component: "list-immovables.use-case",
      action: "renewExpiredReminder",
      reminderId: reminder.id,
      immovableId: immovable.id,
      newDate,
    });
    return false;
  }
};

// ===== FUNCIONES AUXILIARES =====

/**
 * Procesa renovaciones de reminders expirados para todos los immovables
 */
const processReminderRenewals = (
  immovables: ImmovableWithReminders[],
  fetcher: HttpAdapter
): Promise<boolean>[] => {
  const renewalPromises: Promise<boolean>[] = [];

  for (const immovable of immovables) {
    const expiredReminderId = findExpiredReminderToRenew(immovable.reminders);

    if (expiredReminderId) {
      const fullReminder = immovable.reminders.find(r => r.id === expiredReminderId);
      if (fullReminder) {
        renewalPromises.push(
          renewExpiredReminder(immovable, fullReminder, fetcher).catch(() => false)
        );
      }
    }
  }

  return renewalPromises;
};

/**
 * Verifica si hay renovaciones exitosas en los resultados
 */
const hasSuccessfulRenewals = (renewalResults: PromiseSettledResult<boolean>[]): boolean => {
  return renewalResults.some(result =>
    result.status === 'fulfilled' && result.value === true
  );
};

/**
 * Recarga los immovables después de renovaciones exitosas
 */
const reloadImmovablesAfterRenewals = async (
  fetcher: HttpAdapter
): Promise<ImmovableWithReminders[]> => {
  const updatedDto = await fetcher.get<ListImmovablesDTO>(`/immovables`, { withCredentials: true });
  return mapListImmovablesDTOToEntities(updatedDto);
};

/**
 * Maneja errores HTTP y construye el error apropiado
 */
const handleListImmovablesError = (error: unknown): never => {
  if (axios.isCancel(error)) {
    throw new RequestCancelledError();
  }

  if (isAxiosHttpError(error) && error.response?.status === 401) {
    throw new AuthenticationError();
  }

  logErrorToExternalService(
    error,
    'handleListImmovablesError',
    'handleListImmovablesError',
    'Error al manejar errores de listar inmuebles [flat 28]'
  )

  const message = isAxiosHttpError(error)
    ? error.response?.data?.message ?? 'Error desconocido'
    : 'Error desconocido';

  const status = isAxiosHttpError(error)
    ? error.response?.status ?? 500
    : 500;

  throw new AppError(message, status);
};

/**
 * Limpia el caché de la promesa
 */
const clearCache = (): void => {
  cachedPromise = null;
};

export const listImmovablesUseCase = async (
  fetcher: HttpAdapter
): Promise<ImmovableWithReminders[]> => {
  // Si ya hay una llamada en curso, reutilizar la misma promesa
  if (cachedPromise) {
    return cachedPromise;
  }

  // Crear nueva promesa y cachearla
  cachedPromise = (async () => {
    try {
      const dto = await fetcher.get<ListImmovablesDTO>(`/immovables`, { withCredentials: true });
      const result = mapListImmovablesDTOToEntities(dto);

      // Verificar y renovar reminders expirados automáticamente
      const renewalPromises = processReminderRenewals(result, fetcher);
      const renewalResults = await Promise.allSettled(renewalPromises);
      const hasRenewals = hasSuccessfulRenewals(renewalResults);

      // Recargar immovables después de renovaciones para obtener fechas actualizadas
      if (hasRenewals) {
        const updatedResult = await reloadImmovablesAfterRenewals(fetcher);
        clearCache();
        return updatedResult;
      }

      clearCache();
      return result;
    } catch (error: unknown) {
      clearCache();
      // handleListImmovablesError siempre lanza un error, por lo que este código nunca se alcanza
      return handleListImmovablesError(error);
    }
  })();

  return cachedPromise;
};


