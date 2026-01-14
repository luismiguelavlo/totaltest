import { AxiosAdapter } from './http/axios.adapter';

/**
 * Adapter HTTP para la API de tránsito.
 *
 * Usa directamente la URL configurada en NEXT_PUBLIC_TOTAL_TRANSITO_API_URL.
 * La validación de la variable se deja a nivel de entorno/pipeline.
 *
 * - No usa cookies (servicio externo).
 */

export const totalTransitoApiFetcher = new AxiosAdapter({
  baseURL: (process.env.NEXT_PUBLIC_TOTAL_TRANSITO_API_URL ?? '').trim(),
  withCredentials: false,
});
