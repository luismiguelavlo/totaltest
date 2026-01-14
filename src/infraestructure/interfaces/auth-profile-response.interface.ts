/**
 * DTOs para las respuestas de los endpoints de perfil de usuario
 */

/**
 * Respuesta del endpoint GET /auth/me
 * Estructura real del backend:
 * {
 *   "session": {
 *     "userId": "...",
 *     "expiresAt": "...",
 *     "provider": "email"
 *   },
 *   "profile": {
 *     "id": "...",
 *     "email": "...",
 *     "fullName": "...",
 *     "phoneNumber": "...",
 *     "department": "...",
 *     "documentType": "...",
 *     "documentNumber": "...",
 *     "municipality": "...",
 *     "createdAt": "..."
 *   }
 * }
 */
export interface GetUserProfileResponseDTO {
  session: {
    userId: string;
    expiresAt: string;
    provider: string;
  };
  profile: {
    id: string;
    email: string;
    fullName: string;
    firstName?: string;  // ✨ NUEVO: Nombre completo del backend
    lastName?: string;   // ✨ NUEVO: Apellido completo del backend
    phoneNumber: string;
    departmentId?: number;
    department: string;
    municipalityId?: number;
    municipality?: string;
    documentType?: string;
    documentNumber?: string;
    createdAt?: string;
  };
}

/**
 * Request DTO para PATCH /auth/profile
 * Según la documentación del backend, acepta firstName, lastName, phoneNumber, departmentId y municipalityId
 */
export interface UpdateUserProfileRequestDTO {
  firstName?: string;
  lastName?: string;
  phoneNumber?: string;
  departmentId?: number;
  municipalityId?: number;
}

/**
 * Response DTO para PATCH /auth/profile
 * Según la documentación del backend:
 * {
 *   "message": "Profile updated successfully",
 *   "profile": {
 *     "id": "uuid",
 *     "email": "user@example.com",
 *     "fullName": "Juan Pérez",
 *     "firstName": "Juan",
 *     "lastName": "Pérez",
 *     "phoneNumber": "+573001112233",
 *     "departmentId": 28,
 *     "municipalityId": 1
 *   }
 * }
 */
export interface UpdateUserProfileResponseDTO {
  message?: string;
  profile: {
    id: string;
    email: string;
    fullName: string;
    firstName?: string;
    lastName?: string;
    phoneNumber: string;
    departmentId?: number;
    department?: string;
    municipalityId?: number;
    municipality?: string;
    documentType?: string;
    documentNumber?: string;
    createdAt?: string;
  };
}

/**
 * DTO de razón de eliminación en la respuesta de la API
 * 
 * @public
 */
export interface DeletionReasonDTO {
  id: string;
  reason: string;
}

/**
 * DTO de respuesta del endpoint GET /auth/deletion-reasons
 * 
 * @public
 * @example
 * ```json
 * {
 *   "reasons": [
 *     {
 *       "id": "550e8400-e29b-41d4-a716-446655440000",
 *       "reason": "No uso la aplicación con frecuencia"
 *     }
 *   ]
 * }
 * ```
 */
export interface DeletionReasonsResponseDTO {
  reasons: DeletionReasonDTO[];
}

/**
 * DTO de request para DELETE /auth/account
 * 
 * @public
 * @example
 * ```json
 * {
 *   "reasonId": "550e8400-e29b-41d4-a716-446655440000",
 *   "comment": "No uso la aplicación con frecuencia y prefiero otra solución"
 * }
 * ```
 */
export interface DeleteAccountRequestDTO {
  reasonId: string;
  comment?: string;
}

/**
 * DTO de respuesta del endpoint DELETE /auth/account
 * 
 * @public
 * @example
 * ```json
 * {
 *   "message": "Account deleted successfully"
 * }
 * ```
 */
export interface DeleteAccountResponseDTO {
  message: string;
}

