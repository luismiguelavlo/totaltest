/**
 * Domain Entities for Alert Management
 *
 * This module contains the core domain entities that represent the business
 * concepts related to alert configurations and alert times.
 *
 * @module AlertEntities
 * @public
 */

/**
 * Represents an alert time option (e.g., "1 día antes", "7 días antes")
 *
 * @public
 * @example
 * ```typescript
 * const alertTime: AlertTime = {
 *   id: "a1b2c3d4-1234-5678-90ab-cdef12345678",
 *   name: "1 día antes",
 *   daysBefore: 1,
 *   isActive: true
 * };
 * ```
 */
export interface AlertTime {
  /** Unique identifier for the alert time */
  id: string;
  /** Human-readable name (e.g., "1 día antes", "7 días antes") */
  name: string;
  /** Number of days before due date to send alert */
  daysBefore: number;
  /** Whether this option is available for selection */
  isActive: boolean;
}

/**
 * Notification channels available for alerts
 *
 * @public
 */
export type NotificationChannel = "email" | "sms" | "push" | "wpp";

/**
 * Represents an alert configuration for a service reminder
 *
 * @public
 * @example
 * ```typescript
 * const alertConfig: AlertConfiguration = {
 *   id: "f1g2h3i4-4567-8901-23fg-hij456789012",
 *   reminderId: "625a2ac2-ffcf-48a2-aca3-248b3eb05795",
 *   alertTimeId: "a1b2c3d4-1234-5678-90ab-cdef12345678",
 *   isActive: true,
 *   notificationChannels: ["email", "sms"],
 *   nextCheckDate: new Date("2025-12-24T00:00:00.000Z"),
 *   lastSentAt: null,
 *   createdAt: new Date("2025-10-30T00:00:00.000Z"),
 *   updatedAt: new Date("2025-10-30T00:00:00.000Z")
 * };
 * ```
 */
export interface AlertConfiguration {
  /** Unique identifier for the alert configuration */
  id: string;
  /** UUID of the service reminder (null for vehicle debts) */
  reminderId: string | null;
  /** UUID of the vehicle debt (null for immovable reminders) */
  vehicleDebtId: string | null;
  /** UUID of the alert time option */
  alertTimeId: string;
  /** Whether the alert is currently active */
  isActive: boolean;
  /** Array of notification channels */
  notificationChannels: NotificationChannel[];
  /** Next date when the alert system will check if alert should be sent */
  nextCheckDate: Date | null;
  /** Date when the alert was last sent (null if never sent) */
  lastSentAt: Date | null;
  /** Date when the configuration was created */
  createdAt: Date;
  /** Date when the configuration was last updated */
  updatedAt: Date;
}

/**
 * Input for creating a new alert configuration
 * Supports three modes:
 * 1. Single reminder: provide reminderId
 * 2. All vehicles: provide type: "vehicles"
 * 3. All immovables: provide type: "immovables"
 *
 * @public
 * @example
 * ```typescript
 * // Mode 1: Single reminder
 * const input: CreateAlertConfigurationInput = {
 *   reminderId: "625a2ac2-ffcf-48a2-aca3-248b3eb05795",
 *   alertTimeId: "a1b2c3d4-1234-5678-90ab-cdef12345678",
 *   notificationChannels: ["email", "sms"]
 * };
 * 
 * // Mode 2: All vehicles
 * const inputVehicles: CreateAlertConfigurationInput = {
 *   alertTimeId: "a1b2c3d4-1234-5678-90ab-cdef12345678",
 *   type: "vehicles",
 *   notificationChannels: ["wpp"]
 * };
 * 
 * // Mode 3: All immovables
 * const inputImmovables: CreateAlertConfigurationInput = {
 *   alertTimeId: "b2c3d4e5-2345-6789-01bc-def234567890",
 *   type: "immovables",
 *   notificationChannels: ["email", "sms"]
 * };
 * ```
 */
export interface CreateAlertConfigurationInput {
  /** UUID of the service reminder (Mode 1 - cannot be used with type) */
  reminderId?: string;
  /** UUID of the alert time option (from /api/alerts/times) - required */
  alertTimeId: string;
  /** Type of bulk creation: "vehicles" or "immovables" (Mode 2 or 3 - cannot be used with reminderId) */
  type?: "vehicles" | "immovables";
  /** Array of channels - ["email"], ["sms"], ["push"], ["wpp"], or combinations. Defaults to ["wpp"] */
  notificationChannels?: NotificationChannel[];
}

/**
 * Input for updating an existing alert configuration
 *
 * @public
 * @example
 * ```typescript
 * const input: UpdateAlertConfigurationInput = {
 *   notificationChannels: ["email", "push"],
 *   isActive: true
 * };
 * ```
 */
export interface UpdateAlertConfigurationInput {
  /** Array of channels - ["email"], ["sms"], ["push"], ["wpp"], or combinations */
  notificationChannels?: NotificationChannel[];
  /** Boolean to enable/disable the alert */
  isActive?: boolean;
}

/**
 * Input for bulk updating alert configurations by type
 *
 * @public
 * @example
 * ```typescript
 * const input: UpdateBulkAlertConfigurationInput = {
 *   alertTimeId: "a1b2c3d4-1234-5678-90ab-cdef12345678",
 *   type: "vehicles",
 *   notificationChannels: ["email", "push"],
 *   isActive: true
 * };
 * ```
 */
export interface UpdateBulkAlertConfigurationInput {
  /** UUID of the alert time option (from /api/alerts/times) - will be applied to ALL configurations of the type */
  alertTimeId: string;
  /** Type of configurations to update - "vehicles" or "immovables" */
  type: "vehicles" | "immovables";
  /** Array of channels - ["email"], ["sms"], ["push"], ["wpp"], or combinations */
  notificationChannels?: NotificationChannel[];
  /** Boolean to enable/disable the alerts */
  isActive?: boolean;
}

/**
 * Información sobre qué tipos de alertas tiene configuradas el usuario
 */
export interface UserAlertTypesStatus {
  /** Si el usuario tiene alertas de tipo "immovables" configuradas */
  hasImmovables: boolean;
  /** Si el usuario tiene alertas de tipo "vehicles" configuradas */
  hasVehicles: boolean;
  /** Alert time configurado para inmuebles (si existe) */
  immovablesAlertTime: AlertTime | null;
  /** Alert time configurado para vehículos (si existe) */
  vehiclesAlertTime: AlertTime | null;
}


