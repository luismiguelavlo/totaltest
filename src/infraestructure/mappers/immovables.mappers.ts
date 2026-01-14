import { Immovable, ImmovableWithReminders, Reminder, ServiceType, ImmovableType } from '@/core/entities/immovable.entity';
import { CreateImmovableDTO, ListImmovablesDTO, UpdateImmovableResponseDTO, UpdateReminderDueDateResponseDTO } from '@/infraestructure/interfaces/immovables-response.interface';

/**
 * Helper function para mapear los campos comunes de immovable desde DTO a entidad
 */
const mapImmovableFields = (i: {
  id: string;
  name: string;
  immovableType: string;
  department: string;
  city: string;
  address: string;
  createdAt: string;
  updatedAt?: string;
}): Immovable => {
  return {
    id: i.id,
    name: i.name,
    immovableType: i.immovableType as ImmovableType,
    department: i.department,
    city: i.city,
    address: i.address,
    createdAt: new Date(i.createdAt),
    updatedAt: i.updatedAt ? new Date(i.updatedAt) : undefined,
  };
};

export const mapCreateImmovableDTOToEntity = (dto: CreateImmovableDTO): Immovable => {
  return mapImmovableFields(dto.data.immovable);
};

export const mapListImmovablesDTOToEntities = (dto: ListImmovablesDTO): ImmovableWithReminders[] => {
  return dto.data.immovables.map(i => ({
    id: i.id,
    name: i.name,
    immovableType: i.immovableType as ImmovableType,
    department: i.department,
    city: i.municipality ?? '',
    address: i.address,
    createdAt: new Date(i.createdAt),
    updatedAt: i.updatedAt ? new Date(i.updatedAt) : undefined,
    reminders: i.reminders.map(r => ({
      id: r.id,
      serviceTypeId: r.serviceTypeId,
      serviceType: r.serviceType
        ? ({
            id: r.serviceType.id,
            name: r.serviceType.name,
            description: r.serviceType.description,
            category: r.serviceType.category,
            defaultBillingCycle: r.serviceType.defaultBillingCycle,
          } as ServiceType)
        : undefined,
      dueDate: r.dueDate ? new Date(r.dueDate) : null,
      hasPaid: r.hasPaid,
      providerName: r.providerName ?? null,
      accountNumber: r.accountNumber ?? null,
      startDate: r.startDate ? new Date(r.startDate) : null,
      paidDate: r.paidDate ? new Date(r.paidDate) : null,
      notes: r.notes ?? null,
    } as Reminder)),
  }));
};

/**
 * Mapea la respuesta DTO de actualización de reminder a la entidad Reminder
 * @param dto - DTO de respuesta del servicio
 * @returns Entidad Reminder mapeada
 */
export const mapUpdateReminderDueDateDTOToEntity = (dto: UpdateReminderDueDateResponseDTO): Reminder => {
  const r = dto.data.reminder;
  return {
    id: r.id,
    serviceTypeId: r.serviceTypeId,
    serviceType: r.serviceType
      ? ({
          id: r.serviceType.id,
          name: r.serviceType.name,
          description: r.serviceType.description,
          category: r.serviceType.category,
          defaultBillingCycle: r.serviceType.defaultBillingCycle,
        } as ServiceType)
      : undefined,
    dueDate: r.dueDate ? new Date(r.dueDate) : null,
    hasPaid: r.hasPaid,
    providerName: r.providerName ?? null,
    accountNumber: r.accountNumber ?? null,
    startDate: r.startDate ? new Date(r.startDate) : null,
    paidDate: r.paidDate ? new Date(r.paidDate) : null,
    notes: r.notes ?? null,
  } as Reminder;
};

export const mapUpdateImmovableDTOToEntity = (dto: UpdateImmovableResponseDTO): Immovable => {
  return mapImmovableFields(dto.data.immovable);
};


