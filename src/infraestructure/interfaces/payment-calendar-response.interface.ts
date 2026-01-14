/**
 * DTOs for Payment Calendar API Responses
 *
 * This module contains Data Transfer Objects (DTOs) that represent
 * the structure of API responses for payment calendar endpoints.
 *
 * @module PaymentCalendarResponseDTOs
 * @public
 */

import { PaymentCalendar } from "@/core/entities/payment-calendar.entity";

/**
 * Location DTO from API
 *
 * @public
 */
export interface PaymentCalendarLocationDTO {
  id: number;
  name: string;
  code: string;
  departmentId?: number;
}

/**
 * Vehicle DTO from API
 *
 * @public
 */
export interface PaymentCalendarVehicleDTO {
  plate: string;
  vehicleType: string;
  brand?: string | null;
  model?: string | null;
  year?: number | null;
  displacement?: number | null;
  brandName?: string | null;
  className?: string | null;
  bodyName?: string | null;
  department?: PaymentCalendarLocationDTO | null;
  municipality?: PaymentCalendarLocationDTO | null;
}

/**
 * Reminder DTO from API
 *
 * @public
 */
export interface PaymentCalendarReminderDTO {
  type: "SOAT" | "TECNICOMECANICO" | "IMPUESTO_DEPARTAMENTAL" | "TRANSPORTE_MUNICIPAL";
  vehicle: PaymentCalendarVehicleDTO;
  dueDate: string;
  dueDateFormatted: string;
  hasPaid: boolean;
  daysRemaining: number;
  discountDate?: string | null;
  discountDateFormatted?: string | null;
  discountPercentage?: number | null;
}

/**
 * Vehicle group DTO from API
 *
 * @public
 */
export interface PaymentCalendarVehicleGroupDTO {
  vehicle: PaymentCalendarVehicleDTO;
  reminders: PaymentCalendarReminderDTO[];
}

/**
 * Calendar entry DTO from API
 *
 * @public
 */
export interface PaymentCalendarEntryDTO {
  date: string;
  dateFormatted: string;
  vehicles: PaymentCalendarVehicleGroupDTO[];
}

/**
 * Summary DTO from API
 *
 * @public
 */
export interface PaymentCalendarSummaryDTO {
  totalReminders: number;
  upcomingReminders: number;
  overdueReminders: number;
}

/**
 * Complete payment calendar response DTO
 *
 * @public
 */
export interface GetPaymentCalendarResponseDTO {
  status: {
    code: number;
    message: string;
  };
  data: {
    calendar: PaymentCalendarEntryDTO[];
    summary: PaymentCalendarSummaryDTO;
  };
}

