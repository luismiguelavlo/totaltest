export type ImmovableType = 'house' | 'apartment' | 'mansion' | 'manufactory' | 'offices' | 'factory' | 'garage' | 'store' | 'modern' | 'farm';

export interface ImmovableCreateInput {
  name: string;
  immovableType: ImmovableType;
  departmentId: number; // ID del departamento (integer from catalog)
  municipalityId: number; // ID del municipio (integer from catalog)
  address: string;
  notes?: string;
}

export interface ImmovableUpdateInput {
  name?: string;
  immovableType?: ImmovableType;
  departmentId?: number; // ID del departamento (integer from catalog)
  municipalityId?: number; // ID del municipio (integer from catalog)
  address?: string;
  notes?: string | null;
}

export interface Immovable {
  id: string;
  name: string;
  immovableType: ImmovableType;
  department: string;
  city: string;
  address: string;
  createdAt: Date;
  updatedAt?: Date;
}

export interface ServiceType {
  id: string;
  name: string;
  description: string;
  category: string;
  defaultBillingCycle: number;
}

export interface Reminder {
  id: string;
  serviceTypeId: string;
  serviceType?: ServiceType;
  dueDate: Date | null;
  hasPaid: boolean;
  providerName?: string | null;
  accountNumber?: string | null;
  startDate?: Date | null;
  paidDate?: Date | null;
  notes?: string | null;
}

export interface ImmovableWithReminders extends Immovable {
  reminders: Reminder[];
}

/**
 * Input para actualizar la fecha de vencimiento de un reminder
 */
export interface UpdateReminderDueDateInput {
  reminderId: string;
  dueDate: string; // Formato: "dd-MM-yyyy" (ej: "31-12-2025")
}

/**
 * DTO (Data Transfer Object) for Immovable
 *
 * Plain object representation of Immovable for Redux state.
 * Date fields are stored as ISO strings for serialization.
 *
 * @see Immovable - The entity interface this DTO represents
 */
export interface ImmovableDTO {
  id: string;
  name: string;
  immovableType: ImmovableType;
  department: string;
  city: string;
  address: string;
  createdAt: string; // ISO string format
  updatedAt?: string; // ISO string format (optional)
}

/**
 * DTO (Data Transfer Object) for Reminder
 *
 * Plain object representation of Reminder for Redux state.
 * Date fields are stored as ISO strings or null for serialization.
 *
 * @see Reminder - The entity interface this DTO represents
 */
export interface ReminderDTO {
  id: string;
  serviceTypeId: string;
  serviceType?: ServiceType;
  dueDate: string | null; // ISO string format or null
  hasPaid: boolean;
  providerName?: string | null;
  accountNumber?: string | null;
  startDate?: string | null; // ISO string format or null
  paidDate?: string | null; // ISO string format or null
  notes?: string | null;
}

/**
 * DTO (Data Transfer Object) for ImmovableWithReminders
 *
 * Plain object representation of ImmovableWithReminders for Redux state.
 * Uses ImmovableDTO and ReminderDTO[] for full serialization.
 *
 * @see ImmovableWithReminders - The entity interface this DTO represents
 */
export interface ImmovableWithRemindersDTO extends ImmovableDTO {
  reminders: ReminderDTO[];
}

// ============================================================================
// Conversion Functions: Entity <-> DTO
// ============================================================================

/**
 * Converts a Reminder entity to a ReminderDTO for Redux storage
 *
 * @param reminder - Reminder entity with Date objects
 * @returns ReminderDTO with dates as ISO strings
 * @example
 * ```typescript
 * const dto = reminderToDTO(reminder);
 * ```
 */
export const reminderToDTO = (reminder: Reminder): ReminderDTO => ({
  id: reminder.id,
  serviceTypeId: reminder.serviceTypeId,
  serviceType: reminder.serviceType,
  dueDate: reminder.dueDate?.toISOString() ?? null,
  hasPaid: reminder.hasPaid,
  providerName: reminder.providerName,
  accountNumber: reminder.accountNumber,
  startDate: reminder.startDate?.toISOString() ?? null,
  paidDate: reminder.paidDate?.toISOString() ?? null,
  notes: reminder.notes,
});

/**
 * Converts a ReminderDTO to a Reminder entity
 *
 * @param dto - ReminderDTO with dates as ISO strings
 * @returns Reminder entity with Date objects
 * @example
 * ```typescript
 * const reminder = reminderFromDTO(dto);
 * ```
 */
export const reminderFromDTO = (dto: ReminderDTO): Reminder => ({
  id: dto.id,
  serviceTypeId: dto.serviceTypeId,
  serviceType: dto.serviceType,
  dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
  hasPaid: dto.hasPaid,
  providerName: dto.providerName,
  accountNumber: dto.accountNumber,
  startDate: dto.startDate ? new Date(dto.startDate) : null,
  paidDate: dto.paidDate ? new Date(dto.paidDate) : null,
  notes: dto.notes,
});

/**
 * Converts an Immovable entity to an ImmovableDTO for Redux storage
 *
 * @param immovable - Immovable entity with Date objects
 * @returns ImmovableDTO with dates as ISO strings
 * @example
 * ```typescript
 * const dto = immovableToDTO(immovable);
 * ```
 */
export const immovableToDTO = (immovable: Immovable): ImmovableDTO => ({
  id: immovable.id,
  name: immovable.name,
  immovableType: immovable.immovableType,
  department: immovable.department,
  city: immovable.city,
  address: immovable.address,
  createdAt: immovable.createdAt.toISOString(),
  updatedAt: immovable.updatedAt?.toISOString(),
});

/**
 * Converts an ImmovableDTO to an Immovable entity
 *
 * @param dto - ImmovableDTO with dates as ISO strings
 * @returns Immovable entity with Date objects
 * @example
 * ```typescript
 * const immovable = immovableFromDTO(dto);
 * ```
 */
export const immovableFromDTO = (dto: ImmovableDTO): Immovable => ({
  id: dto.id,
  name: dto.name,
  immovableType: dto.immovableType,
  department: dto.department,
  city: dto.city,
  address: dto.address,
  createdAt: new Date(dto.createdAt),
  updatedAt: dto.updatedAt ? new Date(dto.updatedAt) : undefined,
});

/**
 * Converts an ImmovableWithReminders entity to an ImmovableWithRemindersDTO for Redux storage
 *
 * @param immovable - ImmovableWithReminders entity with Date objects
 * @returns ImmovableWithRemindersDTO with dates as ISO strings
 * @example
 * ```typescript
 * const dto = immovableWithRemindersToDTO(immovable);
 * dispatch(setImmovables([dto]));
 * ```
 */
export const immovableWithRemindersToDTO = (
  immovable: ImmovableWithReminders
): ImmovableWithRemindersDTO => ({
  ...immovableToDTO(immovable),
  reminders: immovable.reminders.map(reminderToDTO),
});

/**
 * Converts an ImmovableWithRemindersDTO to an ImmovableWithReminders entity
 *
 * @param dto - ImmovableWithRemindersDTO with dates as ISO strings
 * @returns ImmovableWithReminders entity with Date objects
 * @example
 * ```typescript
 * const immovable = immovableWithRemindersFromDTO(dto);
 * console.log(immovable.createdAt instanceof Date); // true
 * ```
 */
export const immovableWithRemindersFromDTO = (
  dto: ImmovableWithRemindersDTO
): ImmovableWithReminders => ({
  ...immovableFromDTO(dto),
  reminders: dto.reminders.map(reminderFromDTO),
});


