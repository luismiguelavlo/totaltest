/**
 * Utilidades para mapear errores del backend a campos del formulario de registro
 */

/**
 * Interface interna para mapeo de errores a campos del formulario
 * Solo se usa internamente en este módulo
 */
interface ErrorFieldMapping {
  field: string;
  step: number;
  stepKey: string;
}

/**
 * Mapeo de mensajes de error del backend a campos del formulario
 */
const ERROR_FIELD_MAP: Record<string, ErrorFieldMapping> = {
  // Errores de email
  'Email already registered': {
    field: 'email',
    step: 0,
    stepKey: 'personalInfo'
  },
  'Email already exists': {
    field: 'email',
    step: 0,
    stepKey: 'personalInfo'
  },
  'email already registered': {
    field: 'email',
    step: 0,
    stepKey: 'personalInfo'
  },
  'email already exists': {
    field: 'email',
    step: 0,
    stepKey: 'personalInfo'
  },
  
  // Errores de documento
  'Document already registered': {
    field: 'documentNumber',
    step: 0,
    stepKey: 'personalInfo'
  },
  'Document number already exists': {
    field: 'documentNumber',
    step: 0,
    stepKey: 'personalInfo'
  },
  'document already registered': {
    field: 'documentNumber',
    step: 0,
    stepKey: 'personalInfo'
  },
  'document number already exists': {
    field: 'documentNumber',
    step: 0,
    stepKey: 'personalInfo'
  },
  'Invalid document number': {
    field: 'documentNumber',
    step: 0,
    stepKey: 'personalInfo'
  },
  'invalid document number': {
    field: 'documentNumber',
    step: 0,
    stepKey: 'personalInfo'
  },
};

/**
 * Traduce mensajes de error comunes del inglés al español
 * 
 * @param message - Mensaje de error en inglés
 * @returns Mensaje traducido al español
 */
const translateErrorMessage = (message: string): string => {
  const translations: Record<string, string> = {
    'Email already registered': 'El correo electrónico ya está registrado',
    'Email already exists': 'El correo electrónico ya está registrado',
    'email already registered': 'El correo electrónico ya está registrado',
    'email already exists': 'El correo electrónico ya está registrado',
    'Document already registered': 'El documento ya está registrado',
    'Document number already exists': 'El número de documento ya está registrado',
    'document already registered': 'El documento ya está registrado',
    'document number already exists': 'El número de documento ya está registrado',
    'Invalid document number': 'Número de documento inválido',
    'invalid document number': 'Número de documento inválido',
    'Invalid or expired OTP': 'Código de verificación inválido o expirado',
    'Invalid verification code': 'Código de verificación inválido',
    'Code expired': 'El código ha expirado',
    'invalid or expired otp': 'Código de verificación inválido o expirado',
    'Too many attempts': 'Demasiados intentos',
    'Too Many Requests': 'Demasiados intentos',
  };
  
  // Buscar traducción exacta (case-insensitive)
  const normalized = message.trim();
  if (translations[normalized]) {
    return translations[normalized];
  }
  
  // Buscar traducción normalizada (lowercase)
  const lowerNormalized = normalized.toLowerCase();
  if (translations[lowerNormalized]) {
    return translations[lowerNormalized];
  }
  
  // Buscar coincidencia parcial
  for (const [key, translation] of Object.entries(translations)) {
    if (lowerNormalized.includes(key.toLowerCase()) || key.toLowerCase().includes(lowerNormalized)) {
      return translation;
    }
  }
  
  // Si no hay traducción, retornar el mensaje original
  return message;
};

/**
 * Type guard para verificar si un error tiene la estructura de un error de Axios
 */
function isAxiosError(error: unknown): error is { response?: { data?: { errors?: unknown[]; message?: string; status?: { message?: string }; error?: string } } } {
  return (
    typeof error === 'object' &&
    error !== null &&
    'response' in error &&
    typeof (error as { response?: unknown }).response === 'object' &&
    (error as { response?: { data?: unknown } }).response !== null &&
    'data' in (error as { response: { data?: unknown } }).response
  );
}

// Helper: Verificar si una cadena contiene solo dígitos
const isOnlyDigits = (str: string): boolean => {
  return str.length > 0 && 
         str.length <= 3 && 
         str.split('').every((char: string) => char >= '0' && char <= '9');
};

// Helper: Limpiar mensaje de error removiendo status code HTTP
const cleanErrorMessage = (message: string): string => {
  const trimmedMessage = message.trim();
  const lastSpaceIndex = trimmedMessage.lastIndexOf(' ');
  
  if (lastSpaceIndex <= 0) {
    return trimmedMessage;
  }

  const afterLastSpace = trimmedMessage.slice(lastSpaceIndex + 1);
  
  if (isOnlyDigits(afterLastSpace)) {
    return trimmedMessage.slice(0, lastSpaceIndex).trim();
  }
  
  return trimmedMessage;
};

// Helper: Extraer mensaje de error desde Error genérico
const extractFromGenericError = (error: Error): string => {
  if (!error.message) {
    return 'An error occurred. Please try again.';
  }
  return cleanErrorMessage(error.message);
};

// Helper: Extraer mensaje de error desde Axios error
const extractFromAxiosError = (error: { response?: { data?: { errors?: unknown[]; message?: string; status?: { message?: string }; error?: string } } }): string | null => {
  const data = error.response?.data;
  if (!data) {
    return null;
  }

  // Prioridad 1: Array de errores
  if (Array.isArray(data.errors) && data.errors.length > 0) {
    return String(data.errors[0]);
  }

  // Prioridad 2: Mensaje del status
  if (data.status?.message) {
    return data.status.message;
  }

  // Prioridad 3: Mensaje directo
  if (data.message) {
    return data.message;
  }

  // Prioridad 4: Campo 'error'
  if (typeof data.error === 'string') {
    return data.error;
  }

  return null;
};

/**
 * Extrae el mensaje de error original del backend SIN traducir
 * Útil para mapear errores a campos del formulario
 * 
 * @param error - Error del backend (puede ser Axios error o Error genérico)
 * @returns Mensaje de error original en inglés (sin traducir)
 */
export const extractRawErrorMessage = (error: unknown): string => {
  if (isAxiosError(error)) {
    const axiosMessage = extractFromAxiosError(error);
    if (axiosMessage) {
      return axiosMessage;
    }
  }

  if (error instanceof Error) {
    return extractFromGenericError(error);
  }

  return 'An error occurred. Please try again.';
};

/**
 * Extrae el mensaje de error del formato del backend y lo traduce al español
 * 
 * @param error - Error del backend (puede ser Axios error o Error genérico)
 * @returns Mensaje de error extraído y traducido al español
 */
export const extractErrorMessage = (error: unknown): string => {
  const rawMessage = extractRawErrorMessage(error);
  return translateErrorMessage(rawMessage);
};

/**
 * Mapea un mensaje de error del backend a un campo específico del formulario
 * 
 * @param errorMessage - Mensaje de error del backend
 * @returns Mapeo del error a campo y paso, o null si no se puede mapear
 * 
 * @example
 * ```typescript
 * const mapping = mapErrorToField("Email already registered");
 * // Returns: { field: "email", step: 0, stepKey: "personalInfo" }
 * ```
 */
export const mapErrorToField = (errorMessage: string): ErrorFieldMapping | null => {
  if (!errorMessage) {
    return null;
  }
  
  // Normalizar el mensaje (trim, lowercase)
  const normalized = errorMessage.trim().toLowerCase();
  
  // Buscar coincidencia exacta (case-insensitive)
  const exactMatch = ERROR_FIELD_MAP[errorMessage.trim()];
  if (exactMatch) {
    return exactMatch;
  }
  
  // Buscar coincidencia normalizada
  const normalizedMatch = ERROR_FIELD_MAP[normalized];
  if (normalizedMatch) {
    return normalizedMatch;
  }
  
  // Buscar coincidencia parcial (contiene el texto clave)
  for (const [key, mapping] of Object.entries(ERROR_FIELD_MAP)) {
    if (normalized.includes(key.toLowerCase()) || key.toLowerCase().includes(normalized)) {
      return mapping;
    }
  }
  
  return null;
};

