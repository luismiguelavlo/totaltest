import { HttpAdapter } from '@/config/http/http.adapter';
import { UserProfile, UpdateUserProfileInput } from '@/core/entities/auth.entity';
import { AppError, AuthenticationError, ValidationError, RequestCancelledError, isAxiosHttpError } from '@/core/types/error.types';
import { UpdateUserProfileRequestDTO, UpdateUserProfileResponseDTO } from '@/infraestructure/interfaces/auth-profile-response.interface';
import { mapUpdateUserProfileDTOToEntity } from '@/infraestructure/mappers/auth.mappers';
import { logErrorToExternalService } from '@/utils/error-logger';
import axios from 'axios';

// Helper: Construir request body desde el input
const buildUpdateProfileRequestBody = (
  input: UpdateUserProfileInput
): Partial<UpdateUserProfileRequestDTO> => {
  const requestBody: Partial<UpdateUserProfileRequestDTO> = {};

  if (input.firstName !== undefined) {
    requestBody.firstName = input.firstName;
  }

  if (input.lastName !== undefined) {
    requestBody.lastName = input.lastName;
  }

  if (input.phoneNumber !== undefined) {
    requestBody.phoneNumber = input.phoneNumber;
  }

  if (input.departmentId !== undefined && input.departmentId > 0) {
    requestBody.departmentId = input.departmentId;
  }

  if (input.municipalityId !== undefined && input.municipalityId > 0) {
    requestBody.municipalityId = input.municipalityId;
  }

  return requestBody;
};

// Helper: Validar que el request body no esté vacío
const validateRequestBody = (requestBody: Partial<UpdateUserProfileRequestDTO>): void => {
  if (Object.keys(requestBody).length === 0) {
    throw new Error('No se proporcionaron campos para actualizar');
  }
};

// Helper: Manejar errores de actualización de perfil
const handleUpdateProfileError = (error: unknown): never => {
  if (axios.isCancel(error)) {
    throw new RequestCancelledError();
  }

  if (isAxiosHttpError(error) && error.response?.status === 401) {
    throw new AuthenticationError();
  }

  if (isAxiosHttpError(error) && error.response?.status === 400) {
    const validationErrors = error.response?.data?.errors;
    const message = error.response?.data?.message ?? 'Error de validación';
    throw new ValidationError(message, validationErrors);
  }

  logErrorToExternalService(
    error,
    'handleUpdateProfileError',
    'handleUpdateProfileError',
    'Error al manejar errores de actualización de perfil [flat 22]'
  )

  const errorMessage = isAxiosHttpError(error)
    ? error.response?.data?.message ?? 'Error desconocido'
    : 'Error desconocido';
  const statusCode = isAxiosHttpError(error)
    ? error.response?.status ?? 500
    : 500;

  throw new AppError(errorMessage, statusCode);
};

/**
 * Caso de uso para actualizar el perfil del usuario autenticado.
 *
 * Permite actualizar los campos editables del perfil:
 * - Nombre (firstName)
 * - Apellido (lastName)
 * - Número de teléfono (phoneNumber)
 * - ID del departamento (departmentId)
 * - ID del municipio (municipalityId)
 *
 * @param fetcher - Adaptador HTTP para realizar peticiones
 * @param input - Datos del perfil a actualizar
 * @returns Promise que resuelve con el perfil actualizado
 * @throws Error si la petición falla o los datos son inválidos
 *
 * @example
 * ```typescript
 * const updatedProfile = await updateUserProfileUseCase(
 *   totalBackendFetcher,
 *   {
 *     firstName: "Juan",
 *     lastName: "Pérez",
 *     phoneNumber: "+573001234567",
 *     departmentId: 28,
 *     municipalityId: 1
 *   }
 * );
 * ```
 */
export const updateUserProfileUseCase = async (
  fetcher: HttpAdapter,
  input: UpdateUserProfileInput
): Promise<UserProfile> => {
  try {
    const requestBody = buildUpdateProfileRequestBody(input);
    validateRequestBody(requestBody);

    const dto = await fetcher.patch<UpdateUserProfileResponseDTO>(
      `/auth/profile`,
      requestBody as unknown as Record<string, unknown>
    );

    return mapUpdateUserProfileDTOToEntity(dto);
  } catch (error: unknown) {
    // handleUpdateProfileError siempre lanza un error, por lo que este código nunca se alcanza
    return handleUpdateProfileError(error);
  }
};

