import { HttpAdapter } from '@/config/http/http.adapter';
import { VehicleInfoByPlate } from '@/core/entities/vehicle.entity';
import { AppError, AuthenticationError, RequestCancelledError, isAxiosHttpError } from '@/core/types/error.types';
import { VehicleInfoByPlateDTO } from '@/infraestructure/interfaces/vehicle-info-by-plate.interface';
import { mapVehicleInfoByPlateDTOToEntity } from '@/infraestructure/mappers/vehicle-info-by-plate.mappers';
import { logErrorToExternalService } from '@/utils/error-logger';
import { buildTransitoAuth } from '@/utils/transito-auth';
import axios from 'axios';

/**
 * Normaliza un texto quitando tildes y convirtiéndolo a minúsculas.
 *
 * @param text Texto a normalizar
 * @returns Texto sin tildes y en minúsculas
 */
const normalizeText = (text: string): string => {
  return (
    text
      .toLowerCase()
      .normalize('NFD')
      // eslint-disable-next-line @typescript-eslint/prefer-string-replace-all
      .replace(/[\u0300-\u036f]/g, '') // Quita los diacríticos (tildes) - regex necesario, replaceAll no acepta regex
      .trim()
  );
};

/**
 * Construye el body del request para la consulta de vehículo
 */
const buildRequestBody = (plate: string, municipality: string) => {
  const auth = buildTransitoAuth();
  const normalizedMunicipality = normalizeText(municipality);

  return {
    auth,
    placa: plate,
    municipio: normalizedMunicipality,
  };
};

/**
 * Construye la URL completa para logging
 */
const buildFullUrl = (fetcher: HttpAdapter, url: string): string => {
  const baseURL = fetcher.getBaseURL?.() ?? 'N/A';
  return baseURL === 'N/A' ? url : `${baseURL}${url}`;
};

/**
 * Extrae información básica del error
 */
const extractBasicErrorInfo = (error: unknown) => {
  return {
    errorType: error instanceof Error ? error.constructor.name : typeof error,
    errorMessage: error instanceof Error ? error.message : String(error),
    stack: error instanceof Error ? error.stack : undefined,
  };
};

/**
 * Extrae información de la respuesta HTTP
 */
const extractResponseInfo = (response: any, fullUrl: string) => {
  if (!response) {
    return {};
  }

  return {
    responseStatus: response.status,
    responseStatusText: response.statusText,
    responseHeaders: response.headers ? Object.keys(response.headers) : undefined,
    responseData: response.data,
    responseDataType: response.data ? typeof response.data : undefined,
  };
};

/**
 * Extrae información de la configuración de la request
 */
const extractRequestConfigInfo = (config: any, fullUrl: string) => {
  if (!config) {
    return {};
  }

  return {
    requestMethod: config.method,
    requestUrl: config.url,
    requestBaseURL: config.baseURL,
    requestFullURL: config.baseURL && config.url ? `${config.baseURL}${config.url}` : fullUrl,
    requestHeaders: config.headers ? Object.keys(config.headers) : undefined,
    requestData: config.data,
  };
};

/**
 * Extrae información del objeto request
 */
const extractRequestObjectInfo = (request: any) => {
  if (!request) {
    return undefined;
  }

  return {
    method: request?.method,
    path: request?.path,
    host: request?.host,
    protocol: request?.protocol,
  };
};

/**
 * Construye el objeto de log detallado del error
 */
const buildDetailedErrorLog = (error: unknown, fetcher: HttpAdapter, url: string) => {
  const fullUrl = buildFullUrl(fetcher, url);
  const basicInfo = extractBasicErrorInfo(error);
  const isAxiosErr = axios.isAxiosError(error);
  const isHttpErr = isAxiosHttpError(error);
  const axiosError = isAxiosErr ? error : null;
  const response = axiosError?.response;
  const request = axiosError?.request;
  const config = axiosError?.config;

  return {
    ...basicInfo,
    isAxiosError: isAxiosErr,
    isHttpError: isHttpErr,
    ...extractResponseInfo(response, fullUrl),
    ...extractRequestConfigInfo(config, fullUrl),
    requestObject: extractRequestObjectInfo(request),
    code: axiosError?.code,
    timestamp: new Date().toISOString(),
  };
};

/**
 * Construye el log completo de error Axios
 */
const buildAxiosErrorLog = (axiosError: any) => {
  const response = axiosError?.response;
  const request = axiosError?.request;
  const config = axiosError?.config;

  return {
    message: axiosError.message,
    code: axiosError.code,
    config: {
      method: config?.method,
      url: config?.url,
      baseURL: config?.baseURL,
      headers: config?.headers,
      data: config?.data,
    },
    response: response
      ? {
        status: response.status,
        statusText: response.statusText,
        headers: response.headers,
        data: response.data,
      }
      : undefined,
    request: request
      ? {
        method: request?.method,
        path: request?.path,
      }
      : undefined,
  };
};

/**
 * Procesa el error y lanza la excepción apropiada
 */
const processError = (error: unknown, fetcher: HttpAdapter, url: string): never => {
  // Error logging - en producción esto debería ser manejado por un servicio de logging
  // buildDetailedErrorLog y buildAxiosErrorLog están disponibles para debugging si es necesario
  // buildDetailedErrorLog(error, fetcher, url);
  // if (axios.isAxiosError(error)) {
  //   buildAxiosErrorLog(error);
  // }

  // Manejar cancelación de petición
  if (axios.isCancel(error)) {
    throw new RequestCancelledError();
  }

  // Manejar errores de autenticación
  if (isAxiosHttpError(error) && error.response?.status === 401) {
    throw new AuthenticationError();
  }

  logErrorToExternalService(
    error,
    'processError',
    'processError',
    'Error al procesar error [flat 42]'
  );

  // Manejar errores genéricos
  const message = isAxiosHttpError(error) ? error.response?.data?.message ?? 'Error desconocido' : 'Error desconocido';
  const status = isAxiosHttpError(error) ? error.response?.status ?? 500 : 500;

  throw new AppError(message, status);
};

/**
 * Caso de uso para obtener la información completa de un vehículo usando su placa.
 *
 * @param fetcher Adaptador HTTP a utilizar (API de tránsito)
 * @param plate Placa del vehículo a consultar
 * @param municipality Municipio donde se encuentra el vehículo
 */
export const getVehicleInfoByPlateUseCase = async (
  fetcher: HttpAdapter,
  plate: string,
  municipality: string
): Promise<VehicleInfoByPlate> => {
  // Nota: El baseURL ya incluye '/transito', por lo que la url solo debe ser '/deuda/consultar'
  const url = '/deuda/consultar';

  try {
    const body = buildRequestBody(plate, municipality);
    const dto = await fetcher.post<VehicleInfoByPlateDTO>(url, body);

    const entity = mapVehicleInfoByPlateDTOToEntity(dto);

    return entity;
  } catch (error: unknown) {
    processError(error, fetcher, url);
    // Este return nunca se ejecutará porque processError siempre lanza
    // pero es necesario para satisfacer el tipo de retorno de TypeScript
    return {
      owners: [],
      client: 0,
      plate: '',
      totalOwners: 0,
      totalVehicles: 0,
    };
  }
};
