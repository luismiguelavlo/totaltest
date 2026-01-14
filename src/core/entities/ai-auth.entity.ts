/**
 * Entidades de dominio para autenticación en la API de IA
 * 
 * Estas entidades representan los conceptos del negocio
 * relacionados con la autenticación en la API de inteligencia artificial.
 * 
 * @module Entities
 * @since 1.0.0
 */

/**
 * Credenciales de login para la API de IA
 * 
 * @public
 * @example
 * ```typescript
 * const credentials: AILoginInput = {
 *   username: "johndoe",
 *   password: "SecurePass123!"
 * };
 * ```
 */
export interface AILoginInput {
  username: string;
  password: string;
}

/**
 * Respuesta de autenticación de la API de IA
 * 
 * Contiene el token JWT y el tipo de token.
 * 
 * @public
 */
export interface AITokenResponse {
  access_token: string;
  token_type: "bearer";
}

/**
 * Información del usuario de la API de IA
 * 
 * @public
 */
export interface AIUser {
  user_id: string;
  username: string;
  is_active: boolean;
  created_at: string; // ISO 8601 date string
}

/**
 * Respuesta de registro de la API de IA
 * 
 * Contiene información del usuario y el token de autenticación.
 * 
 * @public
 */
export interface AIRegisterResponse {
  user: AIUser;
  token: AITokenResponse;
}

/**
 * Respuesta de login de la API de IA
 * 
 * Contiene el token de autenticación.
 * 
 * @public
 */
export interface AILoginResponse {
  access_token: string;
  token_type: "bearer";
}

/**
 * Perfil del usuario autenticado en la API de IA
 * 
 * @public
 */
export interface AIUserProfile {
  user_id: string;
  username: string;
  is_active: boolean;
  created_at: string; // ISO 8601 date string
}

