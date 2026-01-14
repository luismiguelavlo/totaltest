/**
 * Logger utility para logging en la aplicación
 *
 * Proporciona métodos para logging con diferentes niveles:
 * - info: Información general
 * - error: Errores (también se envían a Sentry)
 * - warn: Advertencias
 * - debug: Debug (solo en desarrollo)
 */

import * as Sentry from '@sentry/nextjs';
import { logErrorToExternalService } from './error-logger';

type LogLevel = 'info' | 'error' | 'warn' | 'debug';

interface LogContext {
  component?: string;
  action?: string;
  [key: string]: unknown;
}

class Logger {
  // ✅ OPTIMIZADO: Detectar ambiente de forma más robusta
  private readonly isDevelopment =
    process.env.NODE_ENV === 'development' ||
    process.env.NEXT_PUBLIC_APP_ENV === 'development' ||
    (typeof window !== 'undefined' && window.location.hostname === 'localhost');

  private log(level: LogLevel, message: string, ...args: unknown[]) {
    // En producción, solo loggear errores críticos para reducir overhead
    if (!this.isDevelopment && level !== 'error') {
      return;
    }

    // En desarrollo, el logging detallado está deshabilitado para reducir overhead
    // Se puede implementar logging detallado en el futuro si es necesario
  }

  info(message: string, context?: LogContext) {
    this.log('info', message, context ?? {});
  }

  /**
   * Envía un error a Sentry con el contexto apropiado
   */
  private sendToSentry(error: Error, message: string, context?: LogContext): void {
    try {
      Sentry.captureException(error, {
        tags: {
          component: context?.component ?? 'Unknown',
          action: context?.action ?? 'Unknown',
        },
        contexts: {
          custom: {
            message,
            ...context,
          },
        },
      });
    } catch (sentryError) {
      // Si Sentry falla, solo loggear (no romper la app)
      this.log('error', 'Error al enviar a Sentry', sentryError);
    }
  }

  /**
   * Crea un Error desde un valor desconocido
   */
  private createErrorFromUnknown(error: unknown, defaultMessage: string): Error {
    if (error instanceof Error) {
      return error;
    }
    if (error && typeof error === 'object' && 'message' in error && typeof error.message === 'string') {
      return new Error(error.message);
    }
    return new Error(defaultMessage);
  }

  /**
   * Maneja el error cuando es una instancia de Error
   */
  private handleErrorInstance(error: Error, message: string, context?: LogContext): void {
    this.log('error', message, {
      ...context,
      error: {
        name: error.name,
        message: error.message,
        stack: error.stack,
      },
    });
    this.sendToSentry(error, message, context);
  }

  /**
   * Maneja el error cuando no es una instancia de Error
   */
  private handleUnknownError(error: unknown, message: string, context?: LogContext): void {
    this.log('error', message, error, context ?? {});

    if (error || context) {
      logErrorToExternalService(
        error,
        'Logger',
        'error',
        'Error al manejar un error desconocido [flat 40]'
      );
      const errorMessage = message ?? 'Error desconocido';
      const sentryError = this.createErrorFromUnknown(error, errorMessage);
      this.sendToSentry(sentryError, message, {
        ...context,
        originalError: error,
      });
    }
  }

  error(message: string, error?: unknown, context?: LogContext) {
    if (error instanceof Error) {
      this.handleErrorInstance(error, message, context);
    } else {
      this.handleUnknownError(error, message, context);
    }
  }

  warn(message: string, context?: LogContext) {
    this.log('warn', message, context ?? {});
  }

  debug(message: string, context?: LogContext) {
    this.log('debug', message, context ?? {});
  }
}

export const logger = new Logger();
