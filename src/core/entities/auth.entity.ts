/**
 * Perfil de usuario autenticado.
 *
 * Entidad de dominio resultante del proceso de verificación de login
 * por código. Representa la información mínima necesaria para la sesión
 * del usuario dentro de la aplicación.
 *
 * @public
 */
export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  firstName?: string; // ✨ NUEVO: Nombre completo (puede tener múltiples palabras)
  lastName?: string;  // ✨ NUEVO: Apellido completo (puede tener múltiples palabras)
  phoneNumber: string;
  department: string;
  departmentId?: number;
  municipality?: string;
  municipalityId?: number;
  documentType?: string;
  documentNumber?: string;
}

/**
 * Entrada para actualizar el perfil del usuario.
 * Se pueden actualizar: nombre, apellido, número de teléfono, departamento y municipio.
 *
 * @public
 */
export interface UpdateUserProfileInput {
  firstName?: string; // Nombre
  lastName?: string; // Apellido
  phoneNumber?: string;
  departmentId?: number; // ID del departamento
  municipalityId?: number; // ID del municipio
}

/**
 * Entrada para solicitar envío de código de verificación al correo.
 *
 * @public
 * @example
 * ```ts
 * const input: SendCodeInput = { email: "user@example.com" };
 * ```
 */
export interface SendCodeInput {
  email: string;
}

/**
 * Entrada para verificar el código de login recibido por correo.
 *
 * @public
 * @remarks
 * En el adapter HTTP se mapea `code` a la propiedad `token` del backend.
 *
 * @example
 * ```ts
 * const input: VerifyCodeInput = { email: "user@example.com", code: "225127" };
 * ```
 */
export interface VerifyCodeInput {
  email: string;
  code: string;
}


/**
 * Datos necesarios para iniciar el registro por correo.
 *
 * @public
 */
export interface RegistrationData {
  email: string;
  firstName: string;
  lastName: string;
  phoneNumber: string;
  departmentId: number;
  municipalityId: number;
  documentType: string;
  documentNumber: string;
}

/**
 * Datos para verificar el registro con el token recibido.
 *
 * @public
 */
export interface RegistrationVerifyInput extends RegistrationData {
  token: string;
}

/**
 * Entrada para reenviar OTP al correo
 */
export interface ResendOtpInput {
  email: string;
}

/**
 * Resultado estándar del reenvío de OTP
 */
export interface ResendOtpResult {
  success: boolean;
  message?: string;
}

/**
 * Datos necesarios para el registro OAuth (Google, Facebook, Apple).
 * 
 * @public
 * @example
 * ```ts
 * const input: OAuthRegistrationInput = {
 *   fullName: "Luis Miguel Avendaño",
 *   phoneNumber: "+573001234567",
 *   departmentId: 68,
 *   municipalityId: 68001,
 *   documentType: "CC",
 *   documentNumber: "1234567890",
 *   acceptedPolicies: true,
 *   email: "usuario@example.com",
 *   authUserId: "uuid"
 * };
 * ```
 */
export interface OAuthRegistrationInput {
  fullName: string;
  firstName?: string;  // ✨ NUEVO: Nombre completo preservado (opcional para compatibilidad)
  lastName?: string;   // ✨ NUEVO: Apellido completo preservado (opcional para compatibilidad)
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
 * Resultado del registro OAuth
 */
export interface OAuthRegistrationResult {
  success: boolean;
  message?: string;
  profile?: UserProfile;
}

/**
 * Razón de eliminación de cuenta.
 * 
 * Representa una razón activa disponible para que el usuario seleccione
 * cuando desea eliminar su cuenta.
 * 
 * @public
 * @example
 * ```ts
 * const reason: DeletionReason = {
 *   id: "550e8400-e29b-41d4-a716-446655440000",
 *   reason: "No uso la aplicación con frecuencia"
 * };
 * ```
 */
export interface DeletionReason {
  /**
   * ID único de la razón (UUID)
   * 
   * Este ID se usa cuando se envía la solicitud de eliminación de cuenta.
   * 
   * @example "550e8400-e29b-41d4-a716-446655440000"
   */
  id: string;
  
  /**
   * Descripción de la razón de eliminación
   * 
   * @example "No uso la aplicación con frecuencia"
   */
  reason: string;
}

/**
 * Entrada para eliminar la cuenta del usuario.
 * 
 * Requiere un reasonId (UUID de la razón de eliminación) y opcionalmente
 * un comentario o sugerencia.
 * 
 * @public
 * @example
 * ```ts
 * const input: DeleteAccountInput = {
 *   reasonId: "550e8400-e29b-41d4-a716-446655440000",
 *   comment: "No uso la aplicación con frecuencia y prefiero otra solución"
 * };
 * ```
 */
export interface DeleteAccountInput {
  /**
   * UUID de la razón de eliminación (obtenido de /auth/deletion-reasons)
   * 
   * @example "550e8400-e29b-41d4-a716-446655440000"
   */
  reasonId: string;
  
  /**
   * Comentario o sugerencia adicional (opcional, máximo 1000 caracteres)
   * 
   * @example "No uso la aplicación con frecuencia y prefiero otra solución"
   * @maxLength 1000
   */
  comment?: string;
}

/**
 * Resultado de la eliminación de cuenta
 */
export interface DeleteAccountResult {
  message: string;
}

