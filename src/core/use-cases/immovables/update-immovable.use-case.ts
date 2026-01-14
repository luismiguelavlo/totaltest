import { HttpAdapter } from '@/config/http/http.adapter';
import { Immovable, ImmovableUpdateInput } from '@/core/entities/immovable.entity';
import { AppError, AuthenticationError, ValidationError, RequestCancelledError, isAxiosHttpError } from '@/core/types/error.types';
import { UpdateImmovableRequestDTO, UpdateImmovableResponseDTO } from '@/infraestructure/interfaces/immovables-response.interface';
import { mapUpdateImmovableDTOToEntity } from '@/infraestructure/mappers/immovables.mappers';
import axios from 'axios';
import { logErrorToExternalService } from '@/utils/error-logger';

/**
 * Caso de uso para actualizar un inmueble existente
 *
 * @param fetcher - Adaptador HTTP para realizar peticiones
 * @param id - ID del inmueble a actualizar
 * @param input - Campos a actualizar
 * @returns inmueble actualizado
 */
export const updateImmovableUseCase = async (
  fetcher: HttpAdapter,
  id: string,
  input: ImmovableUpdateInput
): Promise<Immovable> => {
  try {
    const body: UpdateImmovableRequestDTO = {
      name: input.name,
      immovableType: input.immovableType,
      departmentId: input.departmentId,
      municipalityId: input.municipalityId,
      address: input.address,
      notes: input.notes ?? undefined,
    };

    const dto = await fetcher.patch<UpdateImmovableResponseDTO>(
      `/immovables/${id}`,
      body as unknown as Record<string, unknown>
    );
    return mapUpdateImmovableDTOToEntity(dto);
  } catch (error: unknown) {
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
      'updateImmovableUseCase',
      'updateImmovable',
      'Error al actualizar el inmueble [flat 29]'
    )

    throw new AppError(
      isAxiosHttpError(error)
        ? error.response?.data?.message ?? 'Error desconocido'
        : 'Error desconocido',
      isAxiosHttpError(error)
        ? error.response?.status ?? 500
        : 500
    );
  }
};


