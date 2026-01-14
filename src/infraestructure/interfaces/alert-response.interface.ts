/**
 * Interfaces de respuesta (DTOs) para la API de Alertas
 *
 * Este módulo define los DTOs (Data Transfer Objects) que representan
 * las respuestas de la API de alertas.
 *
 * @module AlertResponseInterfaces
 * @public
 */

/**
 * DTO de alert time en la respuesta de la API
 *
 * @public
 */
export interface AlertTimeDTO {
  id: string;
  name: string;
  daysBefore: number;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

/**
 * DTO de respuesta del endpoint GET /api/alerts/times
 *
 * @public
 * @example
 * ```json
 * {
 *   "status": {
 *     "code": 200,
 *     "message": "Alert times retrieved successfully"
 *   },
 *   "data": [
 *     {
 *       "id": "a1b2c3d4-1234-5678-90ab-cdef12345678",
 *       "name": "1 día antes",
 *       "daysBefore": 1,
 *       "isActive": true
 *     }
 *   ]
 * }
 * ```
 */
export interface GetAlertTimesResponseDTO {
  status: {
    code: number;
    message: string;
  };
  data: AlertTimeDTO[];
}

/**
 * DTO de alert configuration en la respuesta de la API
 *
 * @public
 */
export interface AlertConfigurationDTO {
  id: string;
  reminderId: string | null;
  vehicleDebtId: string | null;
  alertTimeId: string;
  isActive: boolean;
  notificationChannels: string[];
  nextCheckDate: string | null;
  lastSentAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/**
 * DTO de respuesta del endpoint POST /api/alerts/configurations
 * Puede ser respuesta individual (Mode 1) o masiva (Mode 2 o 3)
 *
 * @public
 */
export interface CreateAlertConfigurationResponseDTO {
  status: {
    code: number;
    message: string;
  };
  data:
    | AlertConfigurationDTO
    | {
        count: number;
        type: 'vehicles' | 'immovables';
        configurations: AlertConfigurationDTO[];
      };
}

/**
 * DTO de request para DELETE /api/alerts/configurations (eliminación masiva)
 *
 * @public
 */
export interface DeleteBulkAlertConfigurationRequestDTO {
  type: 'vehicles' | 'immovables';
}

/**
 * DTO de respuesta del endpoint DELETE /api/alerts/configurations (eliminación masiva)
 *
 * @public
 */
export interface DeleteBulkAlertConfigurationResponseDTO {
  status: {
    code: number;
    message: string;
  };
  data: {
    count: number;
    type: 'vehicles' | 'immovables';
  };
}

/**
 * DTO de request para POST /api/alerts/configurations
 * Soporta tres modos:
 * - Mode 1: reminderId (crear para un reminder específico)
 * - Mode 2: type: "vehicles" (crear para todas las deudas vehiculares)
 * - Mode 3: type: "immovables" (crear para todos los recordatorios de inmuebles)
 *
 * @public
 */
export interface CreateAlertConfigurationRequestDTO {
  reminderId?: string;
  alertTimeId: string;
  type?: 'vehicles' | 'immovables';
  notificationChannels?: string[];
}

/**
 * DTO de request para PATCH /api/alerts/configurations/:alertTimeId (actualización masiva)
 *
 * @public
 */
export interface UpdateBulkAlertConfigurationRequestDTO {
  type: 'vehicles' | 'immovables';
  notificationChannels?: string[];
  isActive?: boolean;
}

/**
 * DTO de respuesta del endpoint PATCH /api/alerts/configurations/:alertTimeId (actualización masiva)
 *
 * @public
 */
export interface UpdateBulkAlertConfigurationResponseDTO {
  status: {
    code: number;
    message: string;
  };
  data: {
    count: number;
    type: 'vehicles' | 'immovables';
    configurations: AlertConfigurationDTO[];
  };
}

/**
 * DTO de configuración de alerta del usuario (con información completa)
 */
export interface UserAlertConfigurationDTO {
  id: string;
  type: 'immovable' | 'vehicle';
  alertTime: AlertTimeDTO;
  isActive: boolean;
  notificationChannels: string[];
  lastSentAt: string | null;
  nextCheckDate: string | null;
  createdAt: string;
  updatedAt: string;
  immovable?: {
    id: string;
    address: string;
    department: {
      id: number;
      name: string;
      code: string;
    };
    municipality: {
      id: number;
      name: string;
      code: string;
      departmentId: number;
    };
  };
  reminder?: {
    id: string;
    serviceType: {
      id: string;
      name: string;
      description: string;
      category: string;
    };
    providerName: string | null;
    accountNumber: string | null;
    startDate: string;
    dueDate: string;
    hasPaid: boolean;
  };
  vehicle?: any; // Por si acaso viene información del vehículo
  vehicleDebt?: any; // Por si acaso viene información de la deuda vehicular
}

/**
 * DTO de respuesta del endpoint GET /api/alerts/configurations/user
 * (o similar, que retorna las configuraciones del usuario)
 *
 * @public
 * @example
 * ```json
 * {
 *   "status": {
 *     "code": 200,
 *     "message": "User alert configurations retrieved successfully"
 *   },
 *   "data": {
 *     "alertConfigurations": [
 *       {
 *         "id": "...",
 *         "type": "immovable",
 *         "alertTime": { ... },
 *         ...
 *       }
 *     ],
 *     "total": 8
 *   }
 * }
 * ```
 */
export interface GetUserAlertTimeResponseDTO {
  status: {
    code: number;
    message: string;
  };
  data: {
    alertConfigurations: UserAlertConfigurationDTO[];
    total: number;
  };
}
