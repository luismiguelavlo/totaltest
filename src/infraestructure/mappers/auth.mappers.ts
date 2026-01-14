import { UserProfile, OAuthRegistrationResult, DeletionReason } from "@/core/entities/auth.entity";
import { AuthMeResponse, isAuthMeSuccessResponse } from "@/infraestructure/interfaces/auth-me-response.interface";
import { GetUserProfileResponseDTO, UpdateUserProfileResponseDTO, DeletionReasonsResponseDTO, DeletionReasonDTO } from "@/infraestructure/interfaces/auth-profile-response.interface";
import { OAuthRegistrationResponseDTO } from "@/infraestructure/interfaces/oauth-registration-response.interface";

export interface VerifyResponseDTO {
  message: string;
  profile: {
    id: string;
    email: string;
    fullName: string;
    phoneNumber: string;
    departmentId: number;
    municipalityId: number;
  };
}

export const mapVerifyProfileDTOToEntity = (dto: VerifyResponseDTO["profile"]): UserProfile => {
  // El backend ahora retorna departmentId y municipalityId, pero UserProfile espera department como string
  // Por ahora mapeamos los IDs a strings vacíos, ya que el perfil completo se obtiene después con /auth/me
  return {
    id: dto.id,
    email: dto.email,
    fullName: dto.fullName,
    phoneNumber: dto.phoneNumber,
    department: "", // Se completará con /auth/me
  };
};

/**
 * Mapea la respuesta de /auth/me (cuando success=true) a UserProfile
 * Si el backend usa campos distintos, se normalizan a la entidad de dominio existente
 */
export const mapAuthMeResponseToProfile = (response: AuthMeResponse): UserProfile | null => {
  if (!isAuthMeSuccessResponse(response)) return null;
  const d = response.data;
  return {
    id: d.id,
    email: d.email,
    fullName: d.name, // backend usa `name` → entidad usa `fullName`
    phoneNumber: d.phone ?? "",
    department: "", // no provisto por /me
  };
};

/**
 * Mapea la respuesta de GET /auth/me a UserProfile
 * 
 * @param dto - DTO de respuesta del endpoint /auth/me
 * @returns Entidad UserProfile con todos los datos del perfil
 */
export const mapGetUserProfileDTOToEntity = (dto: GetUserProfileResponseDTO): UserProfile => {
  const { profile } = dto;
  
  return {
    id: profile.id,
    email: profile.email,
    fullName: profile.fullName,
    firstName: profile.firstName,  // ✨ NUEVO: Preservar nombre completo del backend
    lastName: profile.lastName,    // ✨ NUEVO: Preservar apellido completo del backend
    phoneNumber: profile.phoneNumber,
    department: profile.department,
    departmentId: profile.departmentId,
    municipality: profile.municipality,
    municipalityId: profile.municipalityId,
    documentType: profile.documentType,
    documentNumber: profile.documentNumber,
  };
};

/**
 * Mapea la respuesta de PATCH /auth/profile a UserProfile
 * 
 * @param dto - DTO de respuesta del endpoint /auth/profile
 * @returns Entidad UserProfile actualizada
 */
export const mapUpdateUserProfileDTOToEntity = (dto: UpdateUserProfileResponseDTO): UserProfile => {
  const { profile } = dto;
  
  return {
    id: profile.id,
    email: profile.email,
    fullName: profile.fullName,
    firstName: profile.firstName,  // ✨ NUEVO: Preservar nombre completo del backend
    lastName: profile.lastName,     // ✨ NUEVO: Preservar apellido completo del backend
    phoneNumber: profile.phoneNumber,
    department: profile.department ?? "",
    departmentId: profile.departmentId,
    municipality: profile.municipality,
    municipalityId: profile.municipalityId,
    documentType: profile.documentType,
    documentNumber: profile.documentNumber,
  };
};

/**
 * Mapea la respuesta de POST /api/auth/register/oauth/provider/:platform a OAuthRegistrationResult
 * 
 * @param dto - DTO de respuesta del endpoint de registro OAuth
 * @returns Resultado del registro OAuth con perfil mapeado si está disponible
 */
export const mapOAuthRegistrationDTOToEntity = (dto: OAuthRegistrationResponseDTO): OAuthRegistrationResult => {
  // El backend responde con 201 Created y profile cuando es exitoso
  // Si hay profile, consideramos que fue exitoso
  const success = dto.success ?? !!dto.profile;

  const result: OAuthRegistrationResult = {
    success,
    message: dto.message,
  };

  if (dto.profile) {
    // El backend ahora retorna departmentId y municipalityId como integers
    // UserProfile espera department como string, por lo que convertimos el ID a string
    // Nota: En el futuro, UserProfile podría necesitar actualizarse para usar IDs
    result.profile = {
      id: dto.profile.id,
      email: dto.profile.email,
      fullName: dto.profile.fullName,
      firstName: dto.profile.firstName,  // ✨ NUEVO: Preservar nombre completo del backend
      lastName: dto.profile.lastName,   // ✨ NUEVO: Preservar apellido completo del backend
      phoneNumber: dto.profile.phoneNumber,
      department: dto.profile.departmentId.toString(), // Convertir ID a string para compatibilidad
      municipality: dto.profile.municipalityId?.toString(), // Convertir ID a string si existe
      documentType: dto.profile.documentType,
      documentNumber: dto.profile.documentNumber,
    };
  }

  return result;
};

/**
 * Mapea un DTO de razón de eliminación a la entidad de dominio
 * 
 * @param dto - DTO de razón de eliminación de la API
 * @returns Entidad DeletionReason
 * 
 * @public
 * @example
 * ```ts
 * const reason = mapDeletionReasonDTOToEntity({
 *   id: "550e8400-e29b-41d4-a716-446655440000",
 *   reason: "No uso la aplicación con frecuencia"
 * });
 * ```
 */
export const mapDeletionReasonDTOToEntity = (dto: DeletionReasonDTO): DeletionReason => ({
  id: dto.id,
  reason: dto.reason,
});

/**
 * Mapea la respuesta de GET /auth/deletion-reasons a un array de entidades DeletionReason
 * 
 * @param dto - DTO de respuesta del endpoint /auth/deletion-reasons
 * @returns Array de entidades DeletionReason
 * 
 * @public
 * @example
 * ```ts
 * const reasons = mapDeletionReasonsResponseDTOToEntities({
 *   reasons: [
 *     { id: "550e8400-e29b-41d4-a716-446655440000", reason: "No uso la aplicación con frecuencia" }
 *   ]
 * });
 * ```
 */
export const mapDeletionReasonsResponseDTOToEntities = (dto: DeletionReasonsResponseDTO): DeletionReason[] => {
  return dto.reasons.map(mapDeletionReasonDTOToEntity);
};


