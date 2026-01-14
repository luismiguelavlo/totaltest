import { HttpAdapter } from '@/config/http/http.adapter';
import { Department } from '@/core/entities/location.entity';
import { AppError, AuthenticationError, RequestCancelledError, isAxiosHttpError } from '@/core/types/error.types';
import { DepartmentsResponseDTO } from '@/infraestructure/interfaces/location-response.interface';
import { mapDepartmentsResponseToEntities } from '@/infraestructure/mappers/location.mappers';
import { logErrorToExternalService } from '@/utils/error-logger';
import axios from 'axios';

/**
 * Caso de uso para obtener todos los departamentos de Colombia.
 *
 * Realiza una petición GET al endpoint `/location/departments` para obtener
 * todos los departamentos ordenados alfabéticamente.
 *
 * @param fetcher - Adaptador HTTP para realizar peticiones
 * @returns Promise que resuelve con un array de departamentos
 * @throws Error si la petición falla o hay un error de red
 *
 * @public
 * @example
 * ```ts
 * import { totalBackendFetcher } from "@/config/total_backend.adapter";
 * import { getDepartmentsUseCase } from "@/core/use-cases/location/get-departments.use-case";
 *
 * try {
 *   const departments = await getDepartmentsUseCase(totalBackendFetcher);
 *   console.log(departments); // [{ id: 5, name: "Antioquia", code: "05" }, ...]
 * } catch (error) {
 *   console.error("Error al obtener departamentos:", error);
 * }
 * ```
 */
export const getDepartmentsUseCase = async (
  fetcher: HttpAdapter
): Promise<Department[]> => {
  try {
    const dto = await fetcher.get<DepartmentsResponseDTO>("/location/departments");
    return mapDepartmentsResponseToEntities(dto);
  } catch (error: unknown) {
    if (axios.isCancel(error)) {
      throw new RequestCancelledError();
    }

    if (isAxiosHttpError(error) && error.response?.status === 401) {
      throw new AuthenticationError();
    }

    logErrorToExternalService(
      error,
      'getDepartmentsUseCase',
      'getDepartments',
      'Error al obtener los departamentos [flat 31]'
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

