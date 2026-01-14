import { AxiosAdapter } from './http/axios.adapter';

/**
 * Adapter HTTP para la API de SCI.
 *
 * Usa directamente la URL configurada en NEXT_PUBLIC_TOTAL_SCI_API_URL.
 * La validación de la variable se deja a nivel de entorno/pipeline.
 */

export const totalSciApiFetcher = new AxiosAdapter({
  baseURL: (process.env.NEXT_PUBLIC_TOTAL_SCI_API_URL ?? '').trim(),
  withCredentials: false, // SCI API es externa y no requiere cookies
});
