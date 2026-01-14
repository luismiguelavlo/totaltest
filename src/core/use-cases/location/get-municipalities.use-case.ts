import { HttpAdapter } from '@/config/http/http.adapter';
import { Municipality } from '@/core/entities/location.entity';
import { AppError, AuthenticationError, RequestCancelledError, isAxiosHttpError } from '@/core/types/error.types';
import { MunicipalitiesResponseDTO } from '@/infraestructure/interfaces/location-response.interface';
import { mapMunicipalitiesResponseToEntities } from '@/infraestructure/mappers/location.mappers';
import { logErrorToExternalService } from '@/utils/error-logger';
import axios from 'axios';

/**
 * Caso de uso para obtener todos los municipios de un departamento.
 *
 * Realiza una petición GET al endpoint `/location/departments/:id/municipalities`
 * para obtener todos los municipios pertenecientes a un departamento específico.
 *
 * @param fetcher - Adaptador HTTP para realizar peticiones
 * @param departmentId - ID del departamento
 * @returns Promise que resuelve con un array de municipios
 * @throws Error si la petición falla o hay un error de red
 *
 * @public
 * @example
 * ```ts
 * import { totalBackendFetcher } from "@/config/total_backend.adapter";
 * import { getMunicipalitiesUseCase } from "@/core/use-cases/location/get-municipalities.use-case";
 *
 * try {
 *   const municipalities = await getMunicipalitiesUseCase(totalBackendFetcher, 28);
 *   console.log(municipalities); // [{ id: 68001, name: "Bucaramanga", code: "68001", departmentId: 28 }, ...]
 * } catch (error) {
 *   console.error("Error al obtener municipios:", error);
 * }
 * ```
 */
export const getMunicipalitiesUseCase = async (
  fetcher: HttpAdapter,
  departmentId: number
): Promise<Municipality[]> => {
  try {
    const dto = await fetcher.get<MunicipalitiesResponseDTO>(
      `/location/departments/${departmentId}/municipalities`
    );
    return mapMunicipalitiesResponseToEntities(dto);
  } catch (error: unknown) {
    if (axios.isCancel(error)) {
      throw new RequestCancelledError();
    }

    if (isAxiosHttpError(error) && error.response?.status === 401) {
      throw new AuthenticationError();
    }

    logErrorToExternalService(
      error,
      'getMunicipalitiesUseCase',
      'getMunicipalities',
      'Error al obtener los municipios [flat 32]'
    );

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

