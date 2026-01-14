import { AxiosRequestConfig } from 'axios';

export abstract class HttpAdapter {
  /**
   * Obtiene la URL base configurada en el adapter
   * @returns La URL base o undefined si no está disponible
   */
  getBaseURL?(): string | undefined {
    return undefined;
  }

  abstract get<T>(url: string, options?: Record<string, unknown>): Promise<T>;

  abstract post<T>(
    url: string,
    data: Record<string, unknown> | FormData,
    options?: AxiosRequestConfig
  ): Promise<T>;

  abstract put<T>(
    url: string,
    data: Record<string, unknown>,
    options?: Record<string, unknown>
  ): Promise<T>;

  abstract patch<T>(
    url: string,
    data: Record<string, unknown>,
    options?: Record<string, unknown>
  ): Promise<T>;

  abstract delete<T>(
    url: string,
    options?: Record<string, unknown>
  ): Promise<T>;
}
