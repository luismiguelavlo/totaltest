import { HttpAdapter } from '@/config/http/http.adapter';
import { AppError, AuthenticationError, RequestCancelledError, isAxiosHttpError } from '@/core/types/error.types';
import { buildTransitoAuth } from '@/utils/transito-auth';
import type { AxiosRequestConfig } from 'axios';
import axios from 'axios';
import { logErrorToExternalService } from '@/utils/error-logger';

interface TransitVehicleInfo {
  placa: string;
  marca: string;
  linea: string;
  modelo: string;
  departamento: string;
  municipio: string;
  servicio: string;
}

interface TransitOwnerInfo {
  placa: string;
  marca: string;
  linea: string;
  modelo: string;
  departamento: string;
  municipio: string;
  fechapropiedad: string;
  nombre: string;
  tipo_doc?: string;
  tipoDocumento?: string;
  nume_doc?: string;
  numeroDocumento?: string;
  servicio: string;
  actual: string;
  exitoso: string;
  cantidad: number;
  detalle: any[];
}

export interface TransitDebtDTO {
  municipio: string;
  vehiculo?: TransitVehicleInfo;
  propietario?: TransitOwnerInfo;
  cantidadDeudas?: number;
  deudas?: any[] | null;
  valorTotalDeudas?: number;
  exitoso: boolean;
  mensajeError?: string;
  codigoError?: number;
  tipoError?: string;
}

export interface TransitDebtEntity {
  municipio: string;
  vehicle?: TransitVehicleInfo;
  owner?: TransitOwnerInfo;
  totalDebts: number;
  totalAmount: number;
  raw: TransitDebtDTO;
}

export interface SearchTransitDebtProps {
  fetcher: HttpAdapter;
  plate: string;
  municipio: string;
  signal?: AbortSignal;
}

/**
 * Use case para consultar la deuda de tránsito de un vehículo
 * usando el nuevo endpoint de tránsito.
 *
 * No expone detalles de implementación (auth) al resto de la app.
 */
export const searchTransitDebtUseCase = async (props: SearchTransitDebtProps): Promise<TransitDebtEntity> => {
  try {
    if (!props.plate?.trim()) {
      throw new Error('La placa es requerida');
    }

    if (!props.municipio?.trim()) {
      throw new Error('El municipio es requerido');
    }

    const rawMunicipio = props.municipio.trim();
    const normalizedMunicipio = rawMunicipio
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();

    const auth = buildTransitoAuth();

    const config = props.signal
      ? {
        signal: props.signal,
      }
      : undefined;

    const payload = {
      auth,
      placa: props.plate.trim(),
      municipio: normalizedMunicipio,
    };

    const dto = await props.fetcher.post<TransitDebtDTO>(
      '/deuda/consultar',
      payload,
      config as AxiosRequestConfig | undefined
    );

    const totalDebts = dto.cantidadDeudas ?? 0;
    const totalAmount = dto.valorTotalDeudas ?? 0;

    const entity: TransitDebtEntity = {
      municipio: dto.municipio,
      vehicle: dto.vehiculo,
      owner: dto.propietario,
      totalDebts,
      totalAmount,
      raw: dto,
    };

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
      'searchTransitDebtUseCase',
      'searchTransitDebt',
      'Error al consultar la deuda de tránsito [flat 35]'
    );

    throw new AppError(
      isAxiosHttpError(error) ? error.response?.data?.message ?? 'Error desconocido' : 'Error desconocido',
      isAxiosHttpError(error) ? error.response?.status ?? 500 : 500
    );
  }
};
