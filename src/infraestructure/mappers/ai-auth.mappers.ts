/**
 * Mappers para transformar DTOs de autenticación de infraestructura a entidades de dominio
 *
 * Estos mappers transforman las respuestas de la API de IA (DTOs) en entidades
 * de dominio que el resto de la aplicación puede usar.
 *
 * @module Mappers
 * @since 1.0.0
 */

import type { AILoginResponse, AIUserProfile } from '@/core/entities/ai-auth.entity';
import type {
  AILoginResponseDTO,
  AIUserProfileResponseDTO,
} from '@/infraestructure/interfaces/ai-auth-response.interface';

/**
 * Mapea la respuesta de login a una entidad de dominio
 *
 * @param dto - DTO de respuesta de login
 * @returns Entidad de dominio AILoginResponse
 */
export const mapAILoginResponseDTOToEntity = (dto: AILoginResponseDTO): AILoginResponse => {
  return {
    access_token: dto.access_token,
    token_type: dto.token_type,
  };
};

/**
 * Mapea la respuesta del perfil de usuario a una entidad de dominio
 *
 * @param dto - DTO de respuesta del perfil
 * @returns Entidad de dominio AIUserProfile
 */
export const mapAIUserProfileDTOToEntity = (dto: AIUserProfileResponseDTO): AIUserProfile => {
  return {
    user_id: dto.user_id,
    username: dto.username,
    is_active: dto.is_active,
    created_at: dto.created_at,
  };
};
