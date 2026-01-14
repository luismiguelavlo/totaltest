import axios, { AxiosInstance, AxiosRequestConfig } from 'axios';
import { HttpAdapter } from './http.adapter';
import { RequestCancelledError } from '@/core/types/error.types';
import { logHttpError } from '@/utils/error-logger';
import * as http from 'http';
import * as https from 'https';

/**
 * Opciones de configuración para AxiosAdapter
 */
interface Options {
  /** URL base para todas las peticiones */
  baseURL: string;
  /** Parámetros de consulta opcionales */
  params?: Record<string, string>;
  /**
   * Indica si se deben incluir credenciales (cookies) en las peticiones
   * @default true
   *
   * @remarks
   * - `true`: Incluye cookies en peticiones (útil para APIs internas con autenticación por cookies)
   * - `false`: No incluye cookies (útil para APIs externas como SCI que no requieren cookies)
   */
  withCredentials?: boolean;
  /**
   * Timeout en milisegundos para las peticiones HTTP
   * @default 60000 (60 segundos)
   *
   * @remarks
   * - Si se establece en 0, no habrá timeout (no recomendado)
   * - Valores recomendados: 30000 (30s) para APIs internas rápidas, 60000 (60s) para APIs externas o lentas
   */
  timeout?: number;
}

/**
 * Adapter HTTP basado en Axios que implementa la interfaz HttpAdapter
 *
 * Proporciona una implementación unificada para realizar peticiones HTTP
 * con soporte configurable para credenciales (cookies).
 *
 * @example
 * ```typescript
 * // Adapter con credenciales (por defecto)
 * const backendAdapter = new AxiosAdapter({
 *   baseURL: 'https://api.example.com',
 * });
 *
 * // Adapter sin credenciales (para APIs externas)
 * const externalAdapter = new AxiosAdapter({
 *   baseURL: 'https://external-api.com',
 *   withCredentials: false,
 * });
 * ```
 *
 * @remarks
 * - Los errores HTTP se loguean automáticamente al endpoint de logging externo
 * - Las cancelaciones de petición (RequestCancelledError) no se loguean
 * - Los errores 401 se manejan automáticamente con el auth-handler
 */
export class AxiosAdapter implements HttpAdapter {
  private readonly axiosInstance: AxiosInstance;

  /**
   * Crea una nueva instancia de AxiosAdapter
   * @param options - Opciones de configuración del adapter
   */
  constructor(options: Options) {
    // Bypass del proxy para Server Actions (Node.js)
    // Las Server Actions no deben usar el proxy corporativo
    const axiosConfig: AxiosRequestConfig = {
      baseURL: options.baseURL,
      params: options.params,
      withCredentials: options.withCredentials ?? true,
      timeout: options.timeout ?? 60000, // Timeout por defecto de 60 segundos
    };

    // Solo en servidor (Node.js), configurar bypass del proxy
    if (typeof window === 'undefined' && typeof process !== 'undefined' && process.versions?.node) {
      const baseURL = options.baseURL;
      const isHttps = baseURL.startsWith('https://');

      // Crear agents sin proxyREVIS
      if (isHttps) {
        axiosConfig.httpsAgent = new https.Agent({
          rejectUnauthorized: !baseURL.includes('localhost'),
        });
      } else {
        axiosConfig.httpAgent = new http.Agent();
      }

      // Deshabilitar proxy explícitamente
      axiosConfig.proxy = false;
    }

    this.axiosInstance = axios.create(axiosConfig);

    // Interceptor para leer cookies del servidor cuando se ejecuta en Server Actions
    this.axiosInstance.interceptors.request.use(
      async (config) => {
        // Solo en servidor y cuando withCredentials es true
        if (typeof window === 'undefined' && (options.withCredentials ?? true)) {
          try {
            // Importación dinámica para evitar errores en el cliente
            const { cookies: getCookies } = await import('next/headers');
            const cookieStore = await getCookies();
            const allCookies = cookieStore.getAll();

            // Construir header Cookie con todas las cookies del servidor
            const cookieHeader = allCookies.map((cookie) => `${cookie.name}=${cookie.value}`).join('; ');

            if (cookieHeader) {
              config.headers = config.headers ?? {};
              config.headers.Cookie = cookieHeader;
            }
          } catch (error) {
            // Si hay error al leer cookies (ej: fuera de contexto de Server Action),
            // simplemente continuar sin cookies
            console.warn('Error al leer cookies del servidor, continuando sin cookies:', error);
          }
        }

        return config;
      },
      (error) => {
        return Promise.reject(error instanceof Error ? error : new Error(String(error)));
      }
    );

    this.axiosInstance.interceptors.response.use(
      (response) => {
        return response;
      },
      async (error: unknown) => {
        // Detectar 401 y manejar expiración de token
        if (axios.isAxiosError(error) && error.response?.status === 401) {
          const url = error.config?.url;
          const baseURL = error.config?.baseURL ?? options.baseURL;
          const fullUrl = baseURL ? `${baseURL}${url}` : url;

          // Importación dinámica para evitar dependencia circular
          // Manejar 401 de forma asíncrona (no bloquear el reject)
          import('@/services/auth-handler.service')
            .then(({ handle401Error }) => {
              handle401Error(fullUrl, true).catch(() => {
                // Error al manejar 401 (no crítico)
              });
            })
            .catch(() => {
              // Error al importar auth-handler.service (no crítico)
            });
        }

        // ✅ Loggear todos los errores HTTP automáticamente
        // Solo loguear si es un error de Axios (tiene response o request)
        // Ignorar cancelaciones (ya se filtran en logHttpError)
        if (axios.isAxiosError(error)) {
          const url = error.config?.url || 'Unknown';
          const method = error.config?.method?.toUpperCase() || 'Unknown';
          const baseURL = error.config?.baseURL || options.baseURL || '';

          logHttpError(error, {
            component: 'AxiosAdapter',
            action: 'httpRequest',
            endpoint: url,
            method,
            baseURL,
          });
        } else if (error instanceof Error) {
          // Loggear errores que no son de Axios pero son Error
          // (por ejemplo, errores de red, timeout, etc.)
          logHttpError(error, {
            component: 'AxiosAdapter',
            action: 'httpRequest',
            endpoint: 'Unknown',
            method: 'Unknown',
            baseURL: options.baseURL,
          });
        }

        return Promise.reject(error instanceof Error ? error : new Error(String(error)));
      }
    );
  }

  /**
   * Obtiene el baseURL configurado en el adaptador
   * @returns El baseURL configurado o undefined si no está disponible
   */
  getBaseURL(): string | undefined {
    return this.axiosInstance.defaults.baseURL;
  }

  async get<T>(url: string, options?: Record<string, unknown>): Promise<T> {
    const { data } = await this.axiosInstance.get<T>(url, options);
    return data;
  }

  async post<T>(url: string, content: Record<string, unknown>, options?: AxiosRequestConfig): Promise<T> {
    try {
      const { data } = await this.axiosInstance.post<T>(url, content, options);
      return data;
    } catch (error) {
      if (axios.isCancel(error)) {
        throw new RequestCancelledError();
      }
      throw error;
    }
  }

  async patch<T>(url: string, content: Record<string, unknown>, options?: Record<string, unknown>): Promise<T> {
    const { data } = await this.axiosInstance.patch<T>(url, content, options);
    return data;
  }

  async put<T>(url: string, content: Record<string, unknown>, options?: Record<string, unknown>): Promise<T> {
    const { data } = await this.axiosInstance.put<T>(url, content, options);
    return data;
  }

  async delete<T>(url: string, options?: Record<string, unknown>): Promise<T> {
    const { data } = await this.axiosInstance.delete<T>(url, options);
    return data;
  }
}
