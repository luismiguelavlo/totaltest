/**
 * Mappers for Payment Calendar
 *
 * This module handles the mapping between DTOs (Data Transfer Objects)
 * and domain entities for payment calendar data.
 *
 * @module PaymentCalendarMappers
 * @public
 */

import {
  PaymentCalendarLocation,
  PaymentCalendarVehicle,
  PaymentCalendarReminder,
  PaymentCalendarVehicleGroup,
  PaymentCalendarEntry,
  PaymentCalendarSummary,
  PaymentCalendar,
} from "@/core/entities/payment-calendar.entity";
import {
  PaymentCalendarLocationDTO,
  PaymentCalendarVehicleDTO,
  PaymentCalendarReminderDTO,
  PaymentCalendarVehicleGroupDTO,
  PaymentCalendarEntryDTO,
  PaymentCalendarSummaryDTO,
  GetPaymentCalendarResponseDTO,
} from "@/infraestructure/interfaces/payment-calendar-response.interface";

/**
 * Maps location DTO to domain entity
 *
 * @param dto - Location DTO from API
 * @returns Domain entity for location
 */
export const mapPaymentCalendarLocationDTOToEntity = (
  dto: PaymentCalendarLocationDTO
): PaymentCalendarLocation => {
  return {
    id: dto.id,
    name: dto.name,
    code: dto.code,
    departmentId: dto.departmentId,
  };
};

/**
 * Maps vehicle DTO to domain entity
 *
 * @param dto - Vehicle DTO from API
 * @returns Domain entity for vehicle
 */
export const mapPaymentCalendarVehicleDTOToEntity = (
  dto: PaymentCalendarVehicleDTO
): PaymentCalendarVehicle => {
  return {
    plate: dto.plate,
    vehicleType: dto.vehicleType,
    brand: dto.brand ?? null,
    model: dto.model ?? null,
    year: dto.year ?? null,
    displacement: dto.displacement ?? null,
    brandName: dto.brandName ?? null,
    className: dto.className ?? null,
    bodyName: dto.bodyName ?? null,
    department: dto.department
      ? mapPaymentCalendarLocationDTOToEntity(dto.department)
      : null,
    municipality: dto.municipality
      ? mapPaymentCalendarLocationDTOToEntity(dto.municipality)
      : null,
  };
};

/**
 * Maps reminder DTO to domain entity
 *
 * @param dto - Reminder DTO from API
 * @returns Domain entity for reminder
 */
export const mapPaymentCalendarReminderDTOToEntity = (
  dto: PaymentCalendarReminderDTO
): PaymentCalendarReminder => {
  return {
    type: dto.type,
    vehicle: mapPaymentCalendarVehicleDTOToEntity(dto.vehicle),
    dueDate: dto.dueDate,
    dueDateFormatted: dto.dueDateFormatted,
    hasPaid: dto.hasPaid,
    daysRemaining: dto.daysRemaining,
    discountDate: dto.discountDate ?? null,
    discountDateFormatted: dto.discountDateFormatted ?? null,
    discountPercentage: dto.discountPercentage ?? null,
  };
};

/**
 * Maps vehicle group DTO to domain entity
 *
 * @param dto - Vehicle group DTO from API
 * @returns Domain entity for vehicle group
 */
export const mapPaymentCalendarVehicleGroupDTOToEntity = (
  dto: PaymentCalendarVehicleGroupDTO
): PaymentCalendarVehicleGroup => {
  return {
    vehicle: mapPaymentCalendarVehicleDTOToEntity(dto.vehicle),
    reminders: dto.reminders.map(mapPaymentCalendarReminderDTOToEntity),
  };
};

/**
 * Maps calendar entry DTO to domain entity
 *
 * @param dto - Calendar entry DTO from API
 * @returns Domain entity for calendar entry
 */
export const mapPaymentCalendarEntryDTOToEntity = (
  dto: PaymentCalendarEntryDTO
): PaymentCalendarEntry => {
  return {
    date: dto.date,
    dateFormatted: dto.dateFormatted,
    vehicles: dto.vehicles.map(mapPaymentCalendarVehicleGroupDTOToEntity),
  };
};

/**
 * Maps summary DTO to domain entity
 *
 * @param dto - Summary DTO from API
 * @returns Domain entity for summary
 */
export const mapPaymentCalendarSummaryDTOToEntity = (
  dto: PaymentCalendarSummaryDTO
): PaymentCalendarSummary => {
  return {
    totalReminders: dto.totalReminders,
    upcomingReminders: dto.upcomingReminders,
    overdueReminders: dto.overdueReminders,
  };
};

/**
 * Maps complete payment calendar response DTO to domain entity
 *
 * @param dto - Complete response DTO from API
 * @returns Domain entity for payment calendar
 */
export const mapGetPaymentCalendarDTOToEntity = (
  dto: GetPaymentCalendarResponseDTO
): PaymentCalendar => {
  return {
    calendar: dto.data.calendar.map(mapPaymentCalendarEntryDTOToEntity),
    summary: mapPaymentCalendarSummaryDTOToEntity(dto.data.summary),
  };
};

