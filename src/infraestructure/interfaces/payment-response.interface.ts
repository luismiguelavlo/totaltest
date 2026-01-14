/**
 * Interfaces de respuesta (DTOs) para la API de Pagos
 *
 * Este módulo define los DTOs (Data Transfer Objects) que representan
 * las respuestas de la API de pagos de usuarios.
 *
 * @module PaymentResponseInterfaces
 * @public
 */

/**
 * DTO de información de ubicación en la respuesta de la API
 *
 * @public
 */
export interface LocationInfoDTO {
  id: number;
  name: string;
  code: string;
  departmentId?: number;
}

/**
 * DTO de información de vehículo en un pago
 *
 * @public
 */
export interface PaymentVehicleDTO {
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
  department?: LocationInfoDTO;
  municipality?: LocationInfoDTO;
}

/**
 * DTO de información adicional en un pago
 *
 * @public
 */
export interface PaymentAdditionalInfoDTO {
  note?: string;
  transactionId?: string;
  [key: string]: unknown;
}

/**
 * DTO de pago en la respuesta de la API
 *
 * @public
 */
export interface PaymentDTO {
  id: string;
  vehicleId: string;
  vehicle: PaymentVehicleDTO;
  paymentDate: string;
  paymentMethod: string;
  amount: number;
  lateFee: number;
  penalty: number;
  discount: number;
  totalAmount: number;
  additionalInfo: PaymentAdditionalInfoDTO[];
  createdAt: string;
  updatedAt: string;
}

/**
 * DTO de pagos agrupados por vehículo
 *
 * @public
 */
export interface PaymentGroupedByVehicleDTO {
  vehicle: PaymentVehicleDTO;
  payments: PaymentDTO[];
  totalPayments: number;
  totalAmount: number;
}

/**
 * DTO de resumen de pagos
 *
 * @public
 */
export interface PaymentSummaryDTO {
  totalPayments: number;
  totalAmount: number;
  vehiclesCount: number;
}

/**
 * DTO de respuesta del endpoint GET /api/user-payments
 *
 * @public
 * @example
 * ```json
 * {
 *   "status": {
 *     "code": 200,
 *     "message": "User payments retrieved successfully"
 *   },
 *   "data": {
 *     "payments": [...],
 *     "groupedByVehicle": [...],
 *     "summary": {
 *       "totalPayments": 2,
 *       "totalAmount": 145000,
 *       "vehiclesCount": 1
 *     }
 *   }
 * }
 * ```
 */
export interface GetUserPaymentsResponseDTO {
  status: {
    code: number;
    message: string;
  };
  data: {
    payments: PaymentDTO[];
    groupedByVehicle: PaymentGroupedByVehicleDTO[];
    summary: PaymentSummaryDTO;
  };
}

