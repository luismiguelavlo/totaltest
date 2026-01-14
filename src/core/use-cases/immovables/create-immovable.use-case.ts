import { HttpAdapter } from '@/config/http/http.adapter';
import { Immovable, ImmovableCreateInput } from '@/core/entities/immovable.entity';
import { AppError, AuthenticationError, ValidationError, RequestCancelledError, isAxiosHttpError } from '@/core/types/error.types';
import { CreateImmovableDTO } from '@/infraestructure/interfaces/immovables-response.interface';
import { mapCreateImmovableDTOToEntity } from '@/infraestructure/mappers/immovables.mappers';
import axios from 'axios';
import { logErrorToExternalService } from '@/utils/error-logger';

export const createImmovableUseCase = async (
  fetcher: HttpAdapter,
  input: ImmovableCreateInput
): Promise<Immovable> => {
  try {
    const dto = await fetcher.post<CreateImmovableDTO>(
      `/immovables`,
      input as unknown as Record<string, unknown>
    );
    return mapCreateImmovableDTOToEntity(dto);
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
      'createImmovableUseCase',
      'createImmovable',
      'Error al crear el inmueble [flat 26]'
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


