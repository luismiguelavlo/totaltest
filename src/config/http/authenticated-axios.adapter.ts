import { HttpAdapter } from './http.adapter';
import { AxiosAdapter } from './axios.adapter';
import type { AxiosRequestConfig } from 'axios';

/**
 * Opciones de configuración para AuthenticatedAxiosAdapter
 */
interface AuthenticatedOptions {
  /** URL base para todas las peticiones */
  baseURL: string;
  /** Token JWT para autenticación Bearer */
  bearerToken: string;
  /**
   * Indica si se deben incluir credenciales (cookies) en las peticiones
   * @default true
   */
  withCredentials?: boolean;
}

/**
 * Adapter HTTP que envuelve AxiosAdapter y agrega automáticamente
 * el header Authorization con Bearer token a todas las peticiones.
 *
 * Este adapter es útil para Server Actions que necesitan autenticación
 * con token JWT dinámico (que viene del cliente).
 *
 * @example
 * ```typescript
 * // En una Server Action
 * const fetcher = new AuthenticatedAxiosAdapter({
 *   baseURL: process.env.NEXT_PUBLIC_TOTAL_IA_URL!,
 *   bearerToken: tokenFromClient,
 * });
 *
 * const data = await fetcher.get('/api/endpoint');
 * ```
 *
 * @remarks
 * - Hereda toda la funcionalidad de AxiosAdapter (bypass proxy, cookies, logging automático de errores, etc.)
 * - Agrega automáticamente `Authorization: Bearer ${token}` a todas las peticiones
 * - Si el token está vacío, no agrega el header (permite peticiones sin auth)
 * - Los errores HTTP se loguean automáticamente al endpoint de logging externo
 */
export class AuthenticatedAxiosAdapter implements HttpAdapter {
  private readonly adapter: AxiosAdapter;
  private readonly token: string;

  /**
   * Crea una nueva instancia de AuthenticatedAxiosAdapter
   * @param options - Opciones de configuración del adapter
   */
  constructor(options: AuthenticatedOptions) {
    this.token = options.bearerToken;

    // Usar AxiosAdapter para heredar configuración común (bypass proxy, agents, cookies, etc.)
    this.adapter = new AxiosAdapter({
      baseURL: options.baseURL,
      withCredentials: options.withCredentials ?? true,
    });
  }

  /**
   * Agrega el header Authorization con Bearer token a las opciones de la petición
   * @param options - Opciones de configuración de Axios o Record<string, unknown>
   * @returns Opciones con el header Authorization agregado como Record<string, unknown>
   */
  private withAuth(options?: AxiosRequestConfig | Record<string, unknown>): Record<string, unknown> | undefined {
    if (!this.token?.trim()) {
      return options as Record<string, unknown> | undefined;
    }

    const existingHeaders =
      (options && typeof options === 'object' && 'headers' in options
        ? (options.headers as Record<string, string> | undefined)
        : undefined) ?? {};

    return {
      ...(options ?? {}),
      headers: {
        ...existingHeaders,
        Authorization: `Bearer ${this.token}`,
      },
    } as Record<string, unknown>;
  }

  async get<T>(url: string, options?: Record<string, unknown>): Promise<T> {
    return this.adapter.get<T>(url, this.withAuth(options));
  }

  async post<T>(url: string, content: Record<string, unknown>, options?: AxiosRequestConfig): Promise<T> {
    // Convertir AxiosRequestConfig a Record para withAuth, luego pasarlo como AxiosRequestConfig
    const authOptions = this.withAuth(options);
    return this.adapter.post<T>(url, content, authOptions as AxiosRequestConfig);
  }

  async patch<T>(url: string, content: Record<string, unknown>, options?: Record<string, unknown>): Promise<T> {
    return this.adapter.patch<T>(url, content, this.withAuth(options));
  }

  async put<T>(url: string, content: Record<string, unknown>, options?: Record<string, unknown>): Promise<T> {
    return this.adapter.put<T>(url, content, this.withAuth(options));
  }

  async delete<T>(url: string, options?: Record<string, unknown>): Promise<T> {
    return this.adapter.delete<T>(url, this.withAuth(options));
  }
}
