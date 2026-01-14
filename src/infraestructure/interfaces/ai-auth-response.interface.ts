/**
 * Interfaces de respuesta (DTOs) para autenticación en la API de IA
 * 
 * Estas interfaces representan la estructura de datos
 * que retorna la API de inteligencia artificial para autenticación.
 * 
 * @module Interfaces
 * @since 1.0.0
 */

/**
 * DTO de request para POST /api/auth/login
 * 
 * @public
 */
export interface AILoginRequestDTO {
  username: string;
  password: string;
}

/**
 * DTO de respuesta del endpoint POST /api/auth/login
 * 
 * @public
 */
export interface AILoginResponseDTO {
  access_token: string;
  token_type: "bearer";
}

/**
 * DTO de respuesta del endpoint GET /api/auth/me
 * 
 * @public
 */
export interface AIUserProfileResponseDTO {
  user_id: string;
  username: string;
  is_active: boolean;
  created_at: string; // ISO 8601 date string
}

