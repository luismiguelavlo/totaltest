/**
 * Domain Entities for Payment Calendar
 *
 * This module contains the core domain entities that represent the business
 * concepts related to vehicle payment calendar.
 *
 * @module PaymentCalendarEntities
 * @public
 */

/**
 * Represents location information (department and municipality)
 *
 * @public
 */
export interface PaymentCalendarLocation {
  id: number;
  name: string;
  code: string;
  departmentId?: number;
}

/**
 * Represents vehicle information in a payment calendar reminder
 *
 * @public
 */
export interface PaymentCalendarVehicle {
  plate: string;
  vehicleType: string;
  brand?: string | null;
  model?: string | null;
  year?: number | null;
  displacement?: number | null;
  brandName?: string | null;
  className?: string | null;
  bodyName?: string | null;
  department?: PaymentCalendarLocation | null;
  municipality?: PaymentCalendarLocation | null;
}

/**
 * Type of reminder in the payment calendar
 *
 * @public
 */
export type ReminderType = 
  | "SOAT" 
  | "TECNICOMECANICO" 
  | "IMPUESTO_DEPARTAMENTAL" 
  | "TRANSPORTE_MUNICIPAL";

/**
 * Represents a reminder in the payment calendar
 *
 * @public
 */
export interface PaymentCalendarReminder {
  type: ReminderType;
  vehicle: PaymentCalendarVehicle;
  dueDate: string; // ISO format
  dueDateFormatted: string; // "DD MMM YYYY" format
  hasPaid: boolean;
  daysRemaining: number; // Negative if overdue
  discountDate?: string | null; // ISO format
  discountDateFormatted?: string | null; // "DD MMM YYYY" format
  discountPercentage?: number | null;
}

/**
 * Represents a vehicle with its reminders for a specific date
 *
 * @public
 */
export interface PaymentCalendarVehicleGroup {
  vehicle: PaymentCalendarVehicle;
  reminders: PaymentCalendarReminder[];
}

/**
 * Represents a calendar entry for a specific date
 *
 * @public
 */
export interface PaymentCalendarEntry {
  date: string; // ISO format "YYYY-MM-DD"
  dateFormatted: string; // "DD MMM YYYY" format
  vehicles: PaymentCalendarVehicleGroup[];
}

/**
 * Summary statistics for the payment calendar
 *
 * @public
 */
export interface PaymentCalendarSummary {
  totalReminders: number;
  upcomingReminders: number;
  overdueReminders: number;
}

/**
 * Complete payment calendar response
 *
 * @public
 */
export interface PaymentCalendar {
  calendar: PaymentCalendarEntry[];
  summary: PaymentCalendarSummary;
}

