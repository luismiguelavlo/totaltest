/**
 * Search Validity Use Case
 *
 * This use case handles the business logic for searching vehicle tax validity
 * information.
 *
 * @module UseCases
 * @author Luis Miguel Avendaño
 * @since 1.0.0
 */

import { HttpAdapter } from '@/config/http/http.adapter';
import { ValidityMapper } from '../../../infraestructure/mappers/validity.mappers';
import { Validity } from '../../entities/validity.entity';
import { ValidityResponse } from '@/infraestructure/interfaces/validity-response.interface';
import axios, { AxiosRequestConfig } from 'axios';
import { AppError, AuthenticationError, RequestCancelledError, isAxiosHttpError } from '@/core/types/error.types';
import { logErrorToExternalService } from '@/utils/error-logger';

/**
 * Input parameters for the search validity use case
 */
interface SearchValidityProps {
  plateOrDni: string;
  fetcher: HttpAdapter;
  token: string;
  idClient: string;
  idParametro: number;
  signal?: AbortSignal;
}

/**
 * Searches for vehicle tax validity information
 *
 * @param props - Search parameters
 * @returns Promise that resolves to a Validity entity
 * @throws {AppError} When the search fails
 * @throws {AuthenticationError} When authentication fails (401)
 * @throws {RequestCancelledError} When the request is cancelled
 */
export const searchValidityUseCase = async (props: SearchValidityProps): Promise<Validity> => {
  try {
    const config: AxiosRequestConfig = {
      headers: { Authorization: `Bearer ${props.token}` },
      signal: props.signal,
    };

    const response = await props.fetcher.post<ValidityResponse>(
      `/TotalApp/DeudaPlaca/${props.idParametro}`,
      {
        idCliente: props.idClient,
        placa: props.plateOrDni,
      },
      config
    );

    const entity = ValidityMapper.fromResponseToEntity(response);

    return entity;
  } catch (error: unknown) {
    if (axios.isCancel(error)) {
      throw new RequestCancelledError();
    }

    if (isAxiosHttpError(error) && error.response?.status === 401) {
      throw new AuthenticationError();
    }

    logErrorToExternalService(
      error,
      'searchValidityUseCase',
      'searchValidity',
      'Error al consultar la validez de la placa [flat 36]'
    );

    throw new AppError(
      isAxiosHttpError(error) ? error.response?.data?.message ?? 'Error desconocido' : 'Error desconocido',
      isAxiosHttpError(error) ? error.response?.status ?? 500 : 500
    );
  }
};

// Re-export con nombre legacy para compatibilidad
export const searchValidity = searchValidityUseCase;
