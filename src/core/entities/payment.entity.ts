/**
 * Domain Entities for Payment Management
 *
 * This module contains the core domain entities that represent the business
 * concepts related to user payments and payment history.
 *
 * @module PaymentEntities
 * @public
 */

/**
 * Represents location information (department and municipality)
 *
 * @public
 */
export interface LocationInfo {
  id: number;
  name: string;
  code: string;
  departmentId?: number;
}

/**
 * Represents vehicle information in a payment
 *
 * @public
 */
export interface PaymentVehicle {
  id: string;
  plate: string;
  vehicleType: string;
  brand: string;
  model: string;
  year: number;
  displacement?: number;
  brandName?: string;
  className?: string;
  bodyName?: string;
  department?: LocationInfo;
  municipality?: LocationInfo;
}

/**
 * Represents additional information in a payment
 *
 * @public
 */
export interface PaymentAdditionalInfo {
  note?: string;
  transactionId?: string;
  [key: string]: unknown;
}

/**
 * Represents a payment made by the user
 *
 * @public
 * @example
 * ```typescript
 * const payment: Payment = {
 *   id: "a1b2c3d4-1234-5678-90ab-cdef12345678",
 *   vehicleId: "b2c3d4e5-2345-6789-01bc-def123456789",
 *   vehicle: {
 *     id: "b2c3d4e5-2345-6789-01bc-def123456789",
 *     plate: "ABC123",
 *     vehicleType: "car",
 *     brand: "Toyota",
 *     model: "Corolla",
 *     year: 2020
 *   },
 *   paymentDate: "2025-01-15",
 *   paymentMethod: "credit_card",
 *   amount: 100000,
 *   lateFee: 5000,
 *   penalty: 0,
 *   discount: 10000,
 *   totalAmount: 95000,
 *   additionalInfo: [],
 *   createdAt: new Date("2025-01-15T10:30:00.000Z"),
 *   updatedAt: new Date("2025-01-15T10:30:00.000Z")
 * };
 * ```
 */
export interface Payment {
  /** Unique identifier for the payment */
  id: string;
  /** UUID of the vehicle associated with the payment */
  vehicleId: string;
  /** Complete vehicle information with location data */
  vehicle: PaymentVehicle;
  /** Date when payment was made (YYYY-MM-DD format) */
  paymentDate: string;
  /** Payment method (e.g., credit_card, debit_card, bank_transfer, cash) */
  paymentMethod: string;
  /** Base payment amount */
  amount: number;
  /** Late payment interest/fee */
  lateFee: number;
  /** Penalty amount */
  penalty: number;
  /** Discount amount applied */
  discount: number;
  /** Total payment amount (amount + lateFee + penalty - discount) */
  totalAmount: number;
  /** Additional information as array of objects */
  additionalInfo: PaymentAdditionalInfo[];
  /** Payment creation timestamp */
  createdAt: Date;
  /** Payment last update timestamp */
  updatedAt: Date;
}

/**
 * Represents payments grouped by vehicle
 *
 * @public
 */
export interface PaymentGroupedByVehicle {
  /** Vehicle information */
  vehicle: PaymentVehicle;
  /** Array of payments for this vehicle */
  payments: Payment[];
  /** Number of payments for this vehicle */
  totalPayments: number;
  /** Sum of all payments for this vehicle */
  totalAmount: number;
}

/**
 * Represents summary statistics of payments
 *
 * @public
 */
export interface PaymentSummary {
  /** Total number of payments */
  totalPayments: number;
  /** Sum of all payment amounts */
  totalAmount: number;
  /** Number of unique vehicles with payments */
  vehiclesCount: number;
}

/**
 * Represents the complete user payments response
 *
 * @public
 */
export interface UserPayments {
  /** Flat array of all payments (easy to iterate) */
  payments: Payment[];
  /** Payments grouped by vehicle (organized display) */
  groupedByVehicle: PaymentGroupedByVehicle[];
  /** Summary statistics */
  summary: PaymentSummary;
}

