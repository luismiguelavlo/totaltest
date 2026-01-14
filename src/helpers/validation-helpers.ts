/**
 * Funciones de validación reutilizables para el formulario de información personal
 * 
 * Este archivo contiene utilidades de validación que pueden ser reutilizadas
 * en diferentes partes de la aplicación, siguiendo el principio DRY.
 * 
 * @module Helpers
 * @author Senior Frontend Developer
 * @since 1.0.0
 */

/**
 * Document type options with validation rules (readonly for type safety)
 */
const DOCUMENT_TYPE_OPTIONS_READONLY = [
  { 
    label: "Registro civil (RC)", 
    value: "Registro civil (RC)",
    maxLength: 10,
    pattern: /^\d{6,10}$/,
    description: "Solo números (6-10 dígitos)"
  },
  { 
    label: "Tarjeta de identidad (TI)", 
    value: "Tarjeta de identidad (TI)",
    maxLength: 10,
    pattern: /^\d{6,10}$/,
    description: "Solo números (6-10 dígitos)"
  },
  { 
    label: "Cédula de ciudadanía (CC)", 
    value: "Cédula de ciudadanía (CC)",
    maxLength: 10,
    pattern: /^\d{6,10}$/,
    description: "Solo números (6-10 dígitos)"
  },
  { 
    label: "Tarjeta de extranjería (TE)", 
    value: "Tarjeta de extranjería (TE)",
    maxLength: 12,
    pattern: /^[A-Za-z0-9]{5,12}$/,
    description: "Letras y números (5-12 caracteres)"
  },
  { 
    label: "Pasaporte (PP)", 
    value: "Pasaporte (PP)",
    maxLength: 12,
    pattern: /^[A-Za-z0-9]{5,12}$/,
    description: "Letras y números (5-12 caracteres)"
  },
  { 
    label: "Permiso especial de permanencia (PEP)", 
    value: "Permiso especial de permanencia (PEP)",
    maxLength: 15,
    pattern: /^[A-Za-z0-9]{6,15}$/,
    description: "Letras y números (6-15 caracteres)"
  },
  { 
    label: "Documento de identificación extranjero (DIE)", 
    value: "Documento de identificación extranjero (DIE)",
    maxLength: 15,
    pattern: /^[A-Za-z0-9]{6,15}$/,
    description: "Letras y números (6-15 caracteres)"
  },
  { 
    label: "Número de identificación tributaria (NIT)", 
    value: "Número de identificación tributaria (NIT)",
    maxLength: 13,
    pattern: /^\d{7,12}(-\d)?$/,
    description: "Solo números (formato: 123456789-1)"
  },
] as const;

/**
 * Document type options for PrimeReact Dropdown (mutable array)
 */
export const DOCUMENT_TYPE_OPTIONS = [...DOCUMENT_TYPE_OPTIONS_READONLY];

type DocumentType = typeof DOCUMENT_TYPE_OPTIONS_READONLY[number]['value'];

/**
 * Get maximum length for document number input
 * @param docType - Document type
 * @returns Maximum length allowed
 */
export const getDocumentMaxLength = (docType: string): number => {
  const option = DOCUMENT_TYPE_OPTIONS_READONLY.find(opt => opt.value === docType);
  return option?.maxLength ?? 20;
};

/**
 * Get validation pattern for document number input
 * @param docType - Document type
 * @returns Validation pattern
 */
const getDocumentPattern = (docType: string): RegExp => {
  const option = DOCUMENT_TYPE_OPTIONS_READONLY.find(opt => opt.value === docType);
  return option?.pattern ?? /^.*$/;
};

/**
 * Valida el número de documento según el tipo seleccionado
 * @param documentType - Tipo de documento seleccionado
 * @param documentNumber - Número de documento a validar
 * @returns true si el formato es válido, false en caso contrario
 */
export const validateDocumentNumber = (documentType: string, documentNumber: string): boolean => {
  const cleanNumber = documentNumber.trim();
  const option = DOCUMENT_TYPE_OPTIONS_READONLY.find(opt => opt.value === documentType);
  
  if (!option) {
    return true; // Unknown document type, allow it
  }
  
  return option.pattern.test(cleanNumber);
};

/**
 * Obtiene el mensaje de error específico para cada tipo de documento
 * @param documentType - Tipo de documento seleccionado
 * @returns Mensaje de error personalizado
 */
export const getDocumentErrorMessage = (documentType: string): string => {
  const option = DOCUMENT_TYPE_OPTIONS_READONLY.find(opt => opt.value === documentType);
  
  if (!option) {
    return "Formato de documento inválido";
  }
  
  return `El documento debe tener el formato: ${option.description}`;
};

/**
 * Obtiene el acrónimo (RC, TI, CC, TE, PP, PEP, DIE, NIT) desde el valor mostrado
 * del tipo de documento. Si ya es acrónimo, lo retorna en mayúsculas.
 */
export const getDocumentAcronym = (docType: string): string => {
  if (!docType) return "";
  // Casos ya acrónimo
  if (/^[A-Za-z]{2,4}$/.test(docType)) return docType.toUpperCase();

  // Extraer acrónimo entre paréntesis, p. ej. "Cédula de ciudadanía (CC)" → CC
  const acronymPattern = /\(([A-Z]{2,4})\)/;
  const match = acronymPattern.exec(docType);
  if (match?.[1]) return match[1];

  // Fallback por mapa explícito
  const map: Record<string, string> = {
    "Registro civil (RC)": "RC",
    "Tarjeta de identidad (TI)": "TI",
    "Cédula de ciudadanía (CC)": "CC",
    "Tarjeta de extranjería (TE)": "TE",
    "Pasaporte (PP)": "PP",
    "Permiso especial de permanencia (PEP)": "PEP",
    "Documento de identificación extranjero (DIE)": "DIE",
    "Número de identificación tributaria (NIT)": "NIT",
  };
  return map[docType] ?? docType.toUpperCase();
};

/**
 * Valida un nombre (firstName o lastName)
 * @param name - Nombre a validar
 * @param fieldName - Nombre del campo para mensajes de error
 * @returns Objeto con isValid y errorMessage
 */
export const validateName = (name: string, fieldName: 'firstName' | 'lastName') => {
  const fieldLabel = fieldName === 'firstName' ? 'nombre' : 'apellido';
  
  if (!name || name.trim() === "") {
    return {
      isValid: false,
      errorMessage: `El ${fieldLabel} es requerido`
    };
  }
  
  if (name.length < 2) {
    return {
      isValid: false,
      errorMessage: `El ${fieldLabel} debe tener al menos 2 caracteres`
    };
  }
  
  if (name.length > 50) {
    return {
      isValid: false,
      errorMessage: `El ${fieldLabel} no puede exceder 50 caracteres`
    };
  }
  
  if (!/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/.test(name)) {
    return {
      isValid: false,
      errorMessage: `El ${fieldLabel} solo puede contener letras y espacios`
    };
  }
  
  return {
    isValid: true,
    errorMessage: ""
  };
};

/**
 * Valida un número de teléfono
 * @param phoneNumber - Número de teléfono a validar
 * @returns Objeto con isValid y errorMessage
 */
export const validatePhoneNumber = (phoneNumber: string) => {
  if (!phoneNumber || phoneNumber.trim() === "") {
    return {
      isValid: false,
      errorMessage: "El número de celular es requerido"
    };
  }
  
  if (phoneNumber.length < 10) {
    return {
      isValid: false,
      errorMessage: "El número de celular debe tener al menos 10 dígitos"
    };
  }
  
  if (phoneNumber.length > 15) {
    return {
      isValid: false,
      errorMessage: "El número de celular no puede exceder 15 dígitos"
    };
  }
  
  if (!/^[\d+\-\s()]+$/.test(phoneNumber)) {
    return {
      isValid: false,
      errorMessage: "El número de celular solo puede contener números, espacios, guiones y paréntesis"
    };
  }
  
  return {
    isValid: true,
    errorMessage: ""
  };
};

