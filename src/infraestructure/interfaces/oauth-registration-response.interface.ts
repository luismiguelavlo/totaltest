/**
 * DTOs para las respuestas de los endpoints de registro OAuth
 */

/**
 * Request DTO para POST /api/auth/register/oauth/provider/:platform
 * 
 * ✨ ACTUALIZADO: Ahora incluye firstName y lastName por separado
 * para preservar nombres completos con múltiples palabras.
 * 
 * El backend usará firstName y lastName si están disponibles,
 * de lo contrario dividirá fullName como fallback.
 */
export interface OAuthRegistrationRequestDTO {
  fullName: string;
  firstName?: string;  // ✨ NUEVO: Nombre completo (puede tener múltiples palabras)
  lastName?: string;   // ✨ NUEVO: Apellido completo (puede tener múltiples palabras)
  phoneNumber: string;
  departmentId: number;
  municipalityId: number;
  documentType: string;
  documentNumber: string;
  acceptedPolicies: boolean;
  email: string;
  authUserId: string;
}

/**
 * Response DTO para POST /api/auth/register/oauth/provider/:platform
 * 
 * Nota: El backend responde con 201 Created y solo incluye `message` y `profile`.
 * El campo `success` es opcional y se infiere de la presencia de `profile`.
 * 
 * Según la nueva documentación, el profile incluye departmentId y municipalityId como integers.
 */
export interface OAuthRegistrationResponseDTO {
  success?: boolean; // Opcional: el backend puede no enviarlo
  message?: string;
  profile?: {
    id: string;
    email: string;
    fullName: string;
    firstName?: string;  // ✨ NUEVO: Nombre completo del backend
    lastName?: string;   // ✨ NUEVO: Apellido completo del backend
    phoneNumber: string;
    departmentId: number;
    municipalityId: number;
    documentType?: string;
    documentNumber?: string;
    status?: string;
    registrationPlatform?: string;
  };
}

