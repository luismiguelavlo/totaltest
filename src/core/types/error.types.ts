/**
 * Tipos y utilidades para manejo de errores tipado
 * 
 * Este módulo proporciona tipos seguros para el manejo de errores en toda la aplicación,
 * eliminando el uso de `any` y proporcionando type guards y helpers para trabajar con errores.
 * 
 * @module ErrorTypes
 * @since 1.0.0
 */

import axios from 'axios';

/**
 * Clase base para todos los errores de la aplicación
 * 
 * Proporciona una estructura consistente para errores con:
 * - Mensaje descriptivo
 * - Código de estado HTTP
 * - Código de error opcional para categorización
 * - Detalles adicionales opcionales
 * 
 * @example
 * ```typescript
 * throw new AppError('Error al procesar la solicitud', 500, 'PROCESSING_ERROR');
 * ```
 */
export class AppError extends Error {
  constructor(
    message: string,
    public statusCode: number,
    public code?: string,
    public details?: unknown
  ) {
    super(message);
    this.name = this.constructor.name;
    // Mantener el stack trace correcto
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    }
  }
}

/**
 * Error de autenticación (401)
 * 
 * Se lanza cuando el usuario no está autenticado o el token es inválido.
 * Preserva la estructura original del error para que los hooks puedan acceder
 * a `response.data.errors` y `response.data.status.message`.
 * 
 * @example
 * ```typescript
 * if (error.response?.status === 401) {
 *   throw new AuthenticationError('Token inválido', error.response?.data);
 * }
 * ```
 */
export class AuthenticationError extends AppError {
  /**
   * Estructura original de la respuesta del error (preservada para acceso en hooks)
   */
  public readonly responseData?: {
    message?: string;
    errors?: string[];
    status?: {
      message?: string;
      code?: number;
    };
    [key: string]: unknown;
  };

  constructor(
    message: string = 'No autorizado',
    responseData?: {
      message?: string;
      errors?: string[];
      status?: {
        message?: string;
        code?: number;
      };
      [key: string]: unknown;
    }
  ) {
    super(message, 401, 'AUTH_ERROR', responseData);
    this.responseData = responseData;
  }
}

/**
 * Error de validación (400)
 * 
 * Se lanza cuando los datos enviados no son válidos.
 * Puede incluir detalles sobre qué campos fallaron.
 * 
 * @example
 * ```typescript
 * throw new ValidationError('Datos inválidos', {
 *   email: 'El email es requerido',
 *   password: 'La contraseña debe tener al menos 8 caracteres'
 * });
 * ```
 */
export class ValidationError extends AppError {
  constructor(message: string, details?: unknown) {
    super(message, 400, 'VALIDATION_ERROR', details);
  }
}

/**
 * Error de petición cancelada (499)
 * 
 * Se lanza cuando una petición HTTP es cancelada por el usuario o el sistema.
 * Este error generalmente debe ser ignorado silenciosamente.
 * 
 * @example
 * ```typescript
 * if (axios.isCancel(error)) {
 *   throw new RequestCancelledError();
 * }
 * ```
 */
export class RequestCancelledError extends AppError {
  constructor() {
    super('La petición fue cancelada', 499, 'REQUEST_CANCELLED');
  }
}

/**
 * Error de recurso no encontrado (404)
 * 
 * Se lanza cuando el recurso solicitado no existe.
 * Preserva la estructura original del error para que los hooks puedan acceder
 * a `response.data.errors` y `response.data.status.message`.
 * 
 * @example
 * ```typescript
 * if (error.response?.status === 404) {
 *   throw new NotFoundError('El vehículo no fue encontrado', error.response?.data);
 * }
 * ```
 */
export class NotFoundError extends AppError {
  /**
   * Estructura original de la respuesta del error (preservada para acceso en hooks)
   */
  public readonly responseData?: {
    message?: string;
    errors?: string[];
    status?: {
      message?: string;
      code?: number;
    };
    [key: string]: unknown;
  };

  constructor(
    message: string = 'El recurso solicitado no fue encontrado',
    responseData?: {
      message?: string;
      errors?: string[];
      status?: {
        message?: string;
        code?: number;
      };
      [key: string]: unknown;
    }
  ) {
    super(message, 404, 'NOT_FOUND', responseData);
    this.responseData = responseData;
  }
}

/**
 * Estructura estándar de error de respuesta HTTP del backend
 */
export interface HttpErrorResponse {
  status: number;
  data?: {
    message?: string;
    errors?: string[];
    status?: {
      message?: string;
    };
    [key: string]: unknown;
  };
}

/**
 * Error de Axios con estructura conocida
 * 
 * Representa un error de Axios que puede tener:
 * - `response`: Respuesta HTTP con status y data
 * - `status`: Código de estado directo (fallback)
 * - `statusCode`: Código de estado alternativo (fallback)
 * - `message`: Mensaje de error
 */
export interface AxiosHttpError extends Error {
  response?: HttpErrorResponse;
  status?: number;
  statusCode?: number;
  code?: string;
}

/**
 * Error de red o desconocido
 * 
 * Representa errores que no son de HTTP (network errors, timeouts, etc.)
 */
export interface NetworkError extends Error {
  code?: string;
}

/**
 * Union type que representa cualquier tipo de error que puede ocurrir
 * 
 * @deprecated Usar las clases de error específicas (AppError, AuthenticationError, etc.)
 * en lugar de este tipo. Se mantiene para compatibilidad con código existente.
 */
export type AppErrorType = AxiosHttpError | NetworkError | Error;

/**
 * Type guard para verificar si un error es de tipo AxiosHttpError
 * 
 * @param error - Error a verificar
 * @returns `true` si el error tiene estructura de error HTTP
 * 
 * @example
 * ```typescript
 * try {
 *   await apiCall();
 * } catch (error: unknown) {
 *   if (isAxiosHttpError(error)) {
 *     console.log(error.response?.status); // TypeScript sabe que tiene response
 *   }
 * }
 * ```
 */
export const isAxiosHttpError = (error: unknown): error is AxiosHttpError => {
  return (
    typeof error === 'object' &&
    error !== null &&
    ('response' in error || 'status' in error || 'statusCode' in error)
  );
};

/**
 * Type guard para verificar si un error es una instancia de Error
 * 
 * @param error - Error a verificar
 * @returns `true` si el error es una instancia de Error
 */
const isError = (error: unknown): error is Error => {
  return error instanceof Error;
};

/**
 * Extrae el código de estado HTTP de un error
 * 
 * Intenta obtener el código de estado en este orden:
 * 1. `error.response.status` (error de Axios con respuesta)
 * 2. `error.status` (error con status directo)
 * 3. `error.statusCode` (error con statusCode alternativo)
 * 4. `500` (default para errores desconocidos)
 * 
 * @param error - Error del cual extraer el código de estado
 * @returns Código de estado HTTP o 500 si no se puede determinar
 * 
 * @example
 * ```typescript
 * try {
 *   await apiCall();
 * } catch (error: unknown) {
 *   const statusCode = getErrorStatus(error);
 *   if (statusCode === 401) {
 *     // Manejar error de autenticación
 *   }
 * }
 * ```
 */
export const getErrorStatus = (error: unknown): number => {
  if (isAxiosHttpError(error)) {
    return error.response?.status ?? error.status ?? error.statusCode ?? 500;
  }
  return 500;
};

/**
 * Extrae el mensaje de error de un error
 * 
 * Intenta obtener el mensaje en este orden:
 * 1. `error.response.data.message` (mensaje del backend)
 * 2. `error.response.data.status.message` (mensaje alternativo del backend)
 * 3. `error.message` (mensaje del error)
 * 4. Mensaje por defecto
 * 
 * @param error - Error del cual extraer el mensaje
 * @param defaultMessage - Mensaje por defecto si no se puede extraer uno
 * @returns Mensaje de error o mensaje por defecto
 * 
 * @example
 * ```typescript
 * try {
 *   await apiCall();
 * } catch (error: unknown) {
 *   const message = getErrorMessage(error);
 *   toast.error(message);
 * }
 * ```
 */
export const getErrorMessage = (
  error: unknown,
  defaultMessage: string = 'Ocurrió un error, por favor intenta más tarde.'
): string => {
  if (isAxiosHttpError(error)) {
    return (
      error.response?.data?.message ??
      error.response?.data?.status?.message ??
      error.message ??
      defaultMessage
    );
  }
  if (isError(error)) {
    return error.message ?? defaultMessage;
  }
  return defaultMessage;
};

/**
 * Extrae los errores de validación del backend (array de mensajes)
 * 
 * @param error - Error del cual extraer los errores de validación
 * @returns Array de mensajes de error o `undefined` si no hay errores de validación
 * 
 * @example
 * ```typescript
 * try {
 *   await apiCall();
 * } catch (error: unknown) {
 *   const validationErrors = getValidationErrors(error);
 *   if (validationErrors) {
 *     // Mostrar errores de validación en el formulario
 *     validationErrors.forEach(err => console.log(err));
 *   }
 * }
 * ```
 */
export const getValidationErrors = (error: unknown): string[] | undefined => {
  if (isAxiosHttpError(error)) {
    const errors = error.response?.data?.errors;
    if (Array.isArray(errors) && errors.length > 0) {
      return errors;
    }
  }
  return undefined;
};
