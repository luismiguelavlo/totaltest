/**
 * Utilidades para extraer y traducir mensajes de error del login
 *
 * Maneja errores específicos de autenticación por email/código OTP,
 * incluyendo rate limiting y errores de cuenta no encontrada.
 */

/**
 * Helper: Verifica si un carácter es espacio en blanco
 */
const isWhitespace = (char: string): boolean => {
  return char === ' ' || char === '\t' || char === '\n' || char === '\r';
};

/**
 * Helper: Verifica si un carácter es un dígito
 */
const isDigit = (char: string): boolean => {
  return char >= '0' && char <= '9';
};

/**
 * Helper: Encuentra la posición de "seconds" o "segundos" en el mensaje
 */
const findSecondsKeywordIndex = (message: string): number => {
  const lowerMessage = message.toLowerCase();
  const secondsIdx = lowerMessage.indexOf('seconds');
  const segundosIdx = lowerMessage.indexOf('segundos');
  return secondsIdx >= 0 ? secondsIdx : segundosIdx;
};

/**
 * Helper: Encuentra el rango del número antes de la posición objetivo
 */
const findNumberRange = (message: string, targetIdx: number): { start: number; end: number } | null => {
  let numberStart = targetIdx - 1;

  // Retroceder sobre espacios
  while (numberStart >= 0 && isWhitespace(message[numberStart])) {
    numberStart--;
  }

  // Retroceder sobre dígitos para encontrar el inicio del número
  let numberEnd = numberStart + 1;
  while (numberStart >= 0 && isDigit(message[numberStart])) {
    numberStart--;
  }
  numberStart++; // Ajustar al inicio real del número

  if (numberStart < numberEnd && numberEnd <= message.length) {
    return { start: numberStart, end: numberEnd };
  }

  return null;
};

/**
 * Helper: Extrae y valida el número de segundos desde el rango encontrado
 */
const extractAndValidateSeconds = (message: string, range: { start: number; end: number }): string => {
  const numberStr = message.substring(range.start, range.end);
  const parsedNumber = Number.parseInt(numberStr, 10);

  if (!Number.isNaN(parsedNumber) && parsedNumber > 0 && parsedNumber <= 9999) {
    return parsedNumber.toString();
  }

  return 'unos';
};

/**
 * Extrae el número de segundos de un mensaje de error de rate limit
 * de forma segura, evitando backtracking catastrófico en regex
 *
 * @param errorMessage - Mensaje de error que puede contener información de tiempo
 * @returns Número de segundos como string, o 'unos' si no se puede extraer
 */
const extractSecondsFromErrorMessage = (errorMessage: string): string => {
  const MAX_MESSAGE_LENGTH = 500;
  const safeMessage =
    errorMessage.length > MAX_MESSAGE_LENGTH ? errorMessage.substring(0, MAX_MESSAGE_LENGTH) : errorMessage;

  const targetIdx = findSecondsKeywordIndex(safeMessage);

  if (targetIdx < 0) {
    return 'unos';
  }

  const numberRange = findNumberRange(safeMessage, targetIdx);
  if (!numberRange) {
    return 'unos';
  }

  return extractAndValidateSeconds(safeMessage, numberRange);
};

/**
 * Extrae el mensaje de error con prioridad desde diferentes fuentes
 *
 * @param error - Objeto de error que puede tener múltiples estructuras
 * @param defaultMessage - Mensaje por defecto si no se puede extraer uno
 * @returns Mensaje de error extraído
 */
const extractErrorMessage = (error: any, defaultMessage: string): string => {
  return (
    (error?.responseData?.errors && Array.isArray(error.responseData.errors) && error.responseData.errors.length > 0
      ? error.responseData.errors[0]
      : null) ??
    error?.responseData?.status?.message ??
    error?.responseData?.message ??
    error?.response?.data?.errors?.[0] ??
    error?.response?.data?.status?.message ??
    error?.response?.data?.message ??
    error?.message ??
    defaultMessage
  );
};

/**
 * Maneja errores específicos de código de estado 404
 *
 * @param errorMessage - Mensaje de error extraído
 * @returns Mensaje traducido al español o el mensaje original
 */
const handle404Error = (errorMessage: string): string => {
  if (errorMessage?.includes('No account found with this email') || errorMessage?.includes('No account found')) {
    return 'No se encontró una cuenta con este correo electrónico. Por favor, regístrate primero.';
  }

  return errorMessage;
};

/**
 * Maneja errores específicos de código de estado 500 (rate limiting)
 *
 * @param errorMessage - Mensaje de error extraído
 * @returns Mensaje traducido al español o el mensaje original
 */
const handle500Error = (errorMessage: string): string => {
  // Detectar error de rate limit con tiempo específico
  if (
    errorMessage?.includes('Failed to send OTP') &&
    (errorMessage?.includes('seconds') || errorMessage?.includes('segundos'))
  ) {
    const seconds = extractSecondsFromErrorMessage(errorMessage);
    return `Por seguridad, solo puedes solicitar un nuevo código después de ${seconds} segundos. Por favor, espera un momento e intenta de nuevo.`;
  }

  // Detectar error de rate limit excedido (sin tiempo específico)
  if (errorMessage?.includes('Failed to send OTP') && errorMessage?.includes('email rate limit exceeded')) {
    return 'Has excedido el límite de solicitudes de código. Por favor, espera un momento antes de intentar nuevamente.';
  }

  return errorMessage;
};

/**
 * Extrae y traduce mensajes de error del login
 *
 * Maneja diferentes códigos de estado HTTP y traduce mensajes específicos
 * del backend al español.
 *
 * @param error - Error del cual extraer el mensaje
 * @param defaultMessage - Mensaje por defecto si no se puede extraer uno
 * @returns Mensaje de error traducido al español
 *
 * @example
 * ```typescript
 * try {
 *   await sendCode(email);
 * } catch (error) {
 *   const message = extractLoginErrorMessage(error);
 *   toast.show({ severity: 'error', detail: message });
 * }
 * ```
 */
export const extractLoginErrorMessage = (
  error: any,
  defaultMessage: string = 'Error al enviar el código. Por favor, intenta de nuevo.'
): string => {
  const statusCode = error?.response?.status ?? error?.statusCode ?? error?.status?.code;
  const errorMessage = extractErrorMessage(error, defaultMessage);

  // Detectar y traducir errores específicos según código de estado
  if (statusCode === 404) {
    return handle404Error(errorMessage);
  }

  if (statusCode === 500) {
    return handle500Error(errorMessage);
  }

  return errorMessage;
};
