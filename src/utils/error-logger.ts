/**
 * Error Logger Utility
 * 
 * Utilidad para enviar errores HTTP y de autenticación al endpoint de logging externo.
 * Implementa fire-and-forget para no bloquear el flujo de la aplicación.
 * 
 * @module ErrorLogger
 * @since 1.0.0
 */

/**
 * Payload para enviar logs al endpoint externo
 * Según la documentación del endpoint POST /logs/external-error
 */
export interface ExternalErrorLogPayload {
  errorType: string;
  message: string;
  url: string;
  stack: string;
  userAgent: string;
  userId: string | null;
  additionalMessage: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  context: {
    component: string;
    action: string;
    browser: string;
    version: string;
    [key: string]: unknown;
  };
}

/**
 * Contexto adicional para el logging de errores HTTP
 */
export interface HttpErrorLoggerContext {
  component?: string;
  action?: string;
  endpoint?: string;
  method?: string;
  baseURL?: string;
  [key: string]: unknown;
}

/**
 * Contexto adicional para el logging de errores de autenticación
 * Extiende HttpErrorLoggerContext con campos específicos de autenticación
 */
export interface ErrorLoggerContext extends HttpErrorLoggerContext {
  component: string;
  action: string;
  authType?: 'email' | 'oauth' | 'code' | 'password';
  provider?: 'google' | 'facebook' | 'apple' | null;
  email?: string | null;
}

/**
 * Determina la severidad del error basado en el tipo y código de estado
 */
const determineSeverity = (error: unknown, statusCode?: number): 'low' | 'medium' | 'high' | 'critical' => {
  // Errores críticos: 500, errores de red, errores desconocidos
  if (!statusCode || statusCode >= 500) {
    return 'critical';
  }

  // Errores altos: 401, 403 (autenticación/autorización)
  if (statusCode === 401 || statusCode === 403) {
    return 'high';
  }

  // Errores medios: 400, 404 (validación, recursos no encontrados)
  if (statusCode === 400 || statusCode === 404) {
    return 'medium';
  }

  // Errores bajos: otros códigos
  return 'low';
};

/**
 * Extrae el mensaje de error con prioridad
 */
const extractErrorMessage = (error: any): string => {
  // Prioridad 1: errors[0] del backend (más específico)
  if (error?.responseData?.errors && Array.isArray(error.responseData.errors) && error.responseData.errors.length > 0) {
    return error.responseData.errors[0];
  }

  // Prioridad 2: status.message del backend
  if (error?.responseData?.status?.message) {
    return error.responseData.status.message;
  }

  // Prioridad 3: message del responseData
  if (error?.responseData?.message) {
    return error.responseData.message;
  }

  // Prioridad 4: errors[0] del response (compatibilidad)
  if (error?.response?.data?.errors && Array.isArray(error.response.data.errors) && error.response.data.errors.length > 0) {
    return error.response.data.errors[0];
  }

  // Prioridad 5: status.message del response
  if (error?.response?.data?.status?.message) {
    return error.response.data.status.message;
  }

  // Prioridad 6: message del response
  if (error?.response?.data?.message) {
    return error.response.data.message;
  }

  // Prioridad 7: message del error
  if (error?.message) {
    return error.message;
  }

  logErrorToExternalService(
    error,
    'extractErrorMessage',
    'extractErrorMessage',
    'Error al extraer el mensaje de error [flat 39]'
  );

  // Default
  return 'Error desconocido';
};

/**
 * Extrae el código de estado HTTP del error
 */
const extractStatusCode = (error: any): number | undefined => {
  // Prioridad 1: statusCode del error personalizado
  if (error?.statusCode) {
    return error.statusCode;
  }

  // Prioridad 2: status del response
  if (error?.response?.status) {
    return error.response.status;
  }

  // Prioridad 3: status directo
  if (error?.status) {
    return error.status;
  }

  return undefined;
};

/**
 * Extrae el tipo de error
 */
const extractErrorType = (error: unknown): string => {
  if (error instanceof Error) {
    return error.constructor.name || error.name || 'Error';
  }

  if (typeof error === 'object' && error !== null && 'name' in error) {
    return (error as { name: string }).name;
  }

  return 'Error';
};

/**
 * Extrae información del navegador desde userAgent
 */
const extractBrowserInfo = (userAgent: string): { browser: string; version: string } => {
  // Chrome
  if (userAgent.includes('Chrome') && !userAgent.includes('Edg')) {
    const match = userAgent.match(/Chrome\/(\d+)/);
    return {
      browser: 'Chrome',
      version: match ? match[1] : 'unknown',
    };
  }

  // Firefox
  if (userAgent.includes('Firefox')) {
    const match = userAgent.match(/Firefox\/(\d+)/);
    return {
      browser: 'Firefox',
      version: match ? match[1] : 'unknown',
    };
  }

  // Safari
  if (userAgent.includes('Safari') && !userAgent.includes('Chrome')) {
    const match = userAgent.match(/Version\/(\d+)/);
    return {
      browser: 'Safari',
      version: match ? match[1] : 'unknown',
    };
  }

  // Edge
  if (userAgent.includes('Edg')) {
    const match = userAgent.match(/Edg\/(\d+)/);
    return {
      browser: 'Edge',
      version: match ? match[1] : 'unknown',
    };
  }

  return {
    browser: 'Unknown',
    version: 'unknown',
  };
};

/**
 * Obtiene el ID del usuario desde el store de Redux (si está disponible)
 * Como esta función se llama desde use cases (no hooks), no podemos usar useSelector directamente.
 * En su lugar, intentamos obtenerlo desde localStorage o retornamos null.
 */
const getUserId = (): string | null => {
  try {
    // Intentar obtener desde localStorage (si está disponible)
    if (typeof window !== 'undefined') {
      // Algunos sistemas guardan el userId en localStorage
      const storedUser = localStorage.getItem('user');
      if (storedUser) {
        try {
          const user = JSON.parse(storedUser);
          return user?.id || null;
        } catch {
          // Si no es JSON válido, retornar null
        }
      }
    }
  } catch {
    // Silenciar errores de acceso a localStorage
  }

  return null;
};

/**
 * Sanitiza los datos de respuesta para no exponer información sensible
 */
const sanitizeResponseData = (data: any): any => {
  if (!data || typeof data !== 'object') {
    return data;
  }

  const sanitized = { ...data };

  // Remover campos sensibles
  const sensitiveFields = ['password', 'token', 'accessToken', 'refreshToken', 'secret'];

  for (const field of sensitiveFields) {
    if (field in sanitized) {
      sanitized[field] = '[REDACTED]';
    }
  }

  // Si hay un objeto anidado, sanitizarlo recursivamente
  for (const key in sanitized) {
    if (typeof sanitized[key] === 'object' && sanitized[key] !== null) {
      sanitized[key] = sanitizeResponseData(sanitized[key]);
    }
  }

  return sanitized;
};

/**
 * Construye el mensaje adicional con contexto
 */
const buildAdditionalMessage = (error: any, context: HttpErrorLoggerContext | ErrorLoggerContext): string => {
  const parts: string[] = [];

  if (context.action) {
    parts.push(`Acción: ${context.action}`);
  }

  // Campos específicos de autenticación
  if ('authType' in context && context.authType) {
    parts.push(`Tipo de autenticación: ${context.authType}`);
  }

  if ('provider' in context && context.provider) {
    parts.push(`Proveedor: ${context.provider}`);
  }

  if (context.endpoint) {
    parts.push(`Endpoint: ${context.endpoint}`);
  }

  const statusCode = extractStatusCode(error);
  if (statusCode) {
    parts.push(`Código HTTP: ${statusCode}`);
  }

  const defaultMessage = 'authType' in context
    ? 'Error en operación de autenticación'
    : 'Error en petición HTTP';

  return parts.length > 0 ? parts.join(' | ') : defaultMessage;
};

/**
 * Construye el stack trace del error
 */
const buildStackTrace = (error: unknown): string => {
  if (error instanceof Error && error.stack) {
    return error.stack;
  }

  // Si no hay stack disponible, retornar mensaje informativo
  return 'No stack trace available';
};

/**
 * Verifica si un error debe ser ignorado (no logueado)
 * 
 * @param error - Error a verificar
 * @returns true si el error debe ser ignorado, false en caso contrario
 */
const shouldIgnoreError = (error: unknown): boolean => {
  // Ignorar cancelaciones de petición (son intencionales)
  if (typeof error === 'object' && error !== null) {
    const errorAny = error as any;

    // Verificar si es una cancelación de Axios
    if (errorAny?.isCancel === true || errorAny?.message?.includes('cancel')) {
      return true;
    }

    // Verificar si es RequestCancelledError
    if (errorAny?.name === 'RequestCancelledError' || errorAny?.constructor?.name === 'RequestCancelledError') {
      return true;
    }
  }

  return false;
};

/**
 * Envía el error HTTP al endpoint de logging externo
 * 
 * Esta función es fire-and-forget y maneja sus propios errores internamente.
 * No lanza excepciones, por lo que puede ser llamada directamente sin try-catch.
 * 
 * @param error - Error capturado
 * @param context - Contexto adicional del error HTTP
 */
export const logHttpError = (
  error: unknown,
  context: HttpErrorLoggerContext = {}
): void => {
  // Ignorar errores que no deben ser logueados
  if (shouldIgnoreError(error)) {
    return;
  }

  // Ejecutar de forma asíncrona sin bloquear (fire-and-forget)
  // Si falla, simplemente no se loguea (no afecta la UX)
  Promise.resolve().then(async () => {
    try {
      // Obtener URL base del backend
      const baseURL = process.env.NEXT_PUBLIC_TOTAL_BACKEND_URL;
      if (!baseURL) {
        // Silenciar si no hay URL configurada
        return;
      }

      // Construir URL del endpoint
      const endpoint = `${baseURL.replace(/\/$/, '')}/logs/external-error?service_type=frontend_total`;

      // Extraer información del error
      const errorType = extractErrorType(error);
      const message = extractErrorMessage(error as any);
      const statusCode = extractStatusCode(error as any);
      const severity = determineSeverity(error, statusCode);

      // Obtener información del navegador
      const userAgent = typeof navigator !== 'undefined' ? navigator.userAgent : 'Unknown';
      const browserInfo = extractBrowserInfo(userAgent);

      // Obtener URL actual
      const url = typeof window !== 'undefined' ? window.location.href : 'Unknown';

      // Obtener userId
      const userId = getUserId();

      // Construir responseData sanitizado
      const errorAny = error as any;
      const responseData = sanitizeResponseData(
        errorAny?.responseData || errorAny?.response?.data || {}
      );

      // Extraer información de la petición desde el error de Axios
      const requestEndpoint = context.endpoint || errorAny?.response?.config?.url || errorAny?.config?.url || 'Unknown';
      const requestMethod = context.method || errorAny?.response?.config?.method?.toUpperCase() || errorAny?.config?.method?.toUpperCase() || 'Unknown';
      const requestBaseURL = context.baseURL || errorAny?.response?.config?.baseURL || errorAny?.config?.baseURL || '';
      const fullEndpoint = requestBaseURL ? `${requestBaseURL}${requestEndpoint}` : requestEndpoint;

      // Construir payload según la estructura especificada
      const payload = {
        errorType,
        message,
        url,
        stack: buildStackTrace(error),
        userAgent,
        userId,
        additionalMessage: buildAdditionalMessage(error, context),
        severity,
        context: {
          component: context.component || 'HttpAdapter',
          action: context.action || 'httpRequest',
          browser: browserInfo.browser,
          version: browserInfo.version,
          // Campos adicionales del contexto (si existen)
          ...Object.fromEntries(
            Object.entries(context).filter(([key]) =>
              !['component', 'action', 'endpoint', 'method', 'baseURL'].includes(key) &&
              !['browser', 'version'].includes(key)
            )
          ),
        },
      };

      // Enviar al endpoint (fire-and-forget)
      // Usar fetch con keepalive para asegurar que se envíe incluso si la página se cierra
      if (typeof fetch !== 'undefined') {
        fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
          keepalive: true, // Permite que la petición se complete incluso si la página se cierra
        }).catch(() => {
          // Silenciar errores del fetch para no afectar la UX
        });
      }
    } catch (loggerError) {
      // Silenciar errores del logger para no afectar la UX
      // No queremos que un error en el logging cause problemas en la aplicación
    }
  }).catch(() => {
    // Silenciar errores del Promise para no afectar la UX
  });
};

/**
 * Envía el error de autenticación al endpoint de logging externo
 * 
 * Wrapper de logHttpError con contexto específico de autenticación.
 * 
 * @param error - Error capturado
 * @param context - Contexto adicional del error de autenticación
 */
export const logAuthError = (
  error: unknown,
  context: ErrorLoggerContext
): void => {
  // Usar logHttpError con el contexto de autenticación
  logHttpError(error, {
    ...context,
    component: context.component || 'Auth',
    action: context.action || 'authentication',
  });
};

/**
 * Envía un log de error directamente al endpoint externo de logging
 * 
 * Esta función ejecuta una petición POST al endpoint `/logs/external-error?service_type=frontend_total`
 * con el payload completo según la documentación del endpoint.
 * 
 * La función es fire-and-forget: no bloquea el flujo de la aplicación y maneja errores silenciosamente.
 * 
 * @param payload - Payload completo con todos los campos requeridos por el endpoint
 * @returns Promise que se resuelve cuando la petición se completa (o falla silenciosamente)
 * 
 * @example
 * ```ts
 * await sendExternalErrorLog({
 *   errorType: "TypeError",
 *   message: "Cannot read property 'x' of undefined",
 *   url: "https://app.example.com/dashboard",
 *   stack: "Error: Cannot read property 'x' of undefined\n    at DashboardComponent.loadData",
 *   userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
 *   userId: "user-123",
 *   additionalMessage: "El usuario estaba intentando cargar el dashboard",
 *   severity: "high",
 *   context: {
 *     component: "DashboardComponent",
 *     action: "loadDashboardData",
 *     browser: "Chrome",
 *     version: "120.0.0.0"
 *   }
 * });
 * ```
 */
export const sendExternalErrorLog = async (payload: ExternalErrorLogPayload): Promise<void> => {
  // Ejecutar de forma asíncrona sin bloquear (fire-and-forget)
  Promise.resolve().then(async () => {
    try {
      // Obtener URL base del backend
      const baseURL = process.env.NEXT_PUBLIC_TOTAL_BACKEND_URL;
      if (!baseURL) {
        // Silenciar si no hay URL configurada
        console.warn('[sendExternalErrorLog] NEXT_PUBLIC_TOTAL_BACKEND_URL no está configurada');
        return;
      }

      // Construir URL del endpoint
      const endpoint = `${baseURL.replace(/\/$/, '')}/logs/external-error?service_type=frontend_total`;

      // Enviar al endpoint (fire-and-forget)
      // Usar fetch con keepalive para asegurar que se envíe incluso si la página se cierra
      if (typeof fetch !== 'undefined') {
        await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
          keepalive: true, // Permite que la petición se complete incluso si la página se cierra
        });
      }
    } catch (error) {
      // Silenciar errores del fetch para no afectar la UX
      // No queremos que un error en el logging cause problemas en la aplicación
      console.warn('[sendExternalErrorLog] Error al enviar log:', error);
    }
  }).catch(() => {
    // Silenciar errores del Promise para no afectar la UX
  });
};

/**
 * Helper para construir y enviar logs de errores al endpoint externo
 * 
 * Esta función encapsula toda la lógica común para construir el payload
 * y enviar errores al endpoint de logging externo, evitando duplicación de código.
 * 
 * @param error - El error que se va a loggear
 * @param component - Nombre del componente donde ocurrió el error
 * @param action - Acción que se estaba ejecutando cuando ocurrió el error
 * @param additionalMessage - Mensaje adicional descriptivo del error
 * @param severity - Severidad del error (default: 'high')
 * 
 * @example
 * ```typescript
 * try {
 *   // código que puede fallar
 * } catch (error) {
 *   logErrorToExternalService(
 *     error,
 *     'MyComponent',
 *     'handleSubmit',
 *     'Error al procesar el formulario'
 *   );
 *   throw error;
 * }
 * ```
 */
export const logErrorToExternalService = (
  error: unknown,
  component: string,
  action: string,
  additionalMessage: string,
  severity: 'low' | 'medium' | 'high' | 'critical' = 'high'
): void => {
  try {
    const errorMessage = extractErrorMessage(error);
    const errorType = extractErrorType(error);
    const stack = buildStackTrace(error);
    const userId = getUserId();

    // Obtener información del navegador
    const userAgent = typeof navigator !== 'undefined' ? navigator.userAgent : 'Unknown';
    const browserInfo = extractBrowserInfo(userAgent);

    // Construir payload
    const payload: ExternalErrorLogPayload = {
      errorType,
      message: errorMessage,
      url: window.location.href,
      stack,
      userAgent,
      userId,
      additionalMessage,
      severity,
      context: {
        component,
        action,
        browser: browserInfo.browser,
        version: browserInfo.version,
      },
    };

    // Enviar log (fire-and-forget)
    sendExternalErrorLog(payload).catch(() => {
      // Silenciar errores del logging - ya manejados internamente
    });
  } catch (logError) {
    // Error al construir el payload de logging - solo loggear en desarrollo
    if (process.env.NODE_ENV === 'development') {
      console.warn(`[logErrorToExternalService] Error al construir payload de logging para ${component}:`, logError);
    }
  }
};
