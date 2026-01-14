import { AxiosAdapter } from './http/axios.adapter';

/**
 * Adapter HTTP para la API de IUVA.
 *
 * Usa directamente la URL configurada en NEXT_PUBLIC_TOTAL_IUVA_URL.
 * La validación de la variable se deja a nivel de entorno/pipeline.
 */

export const totalIuvaProxyFetcher = new AxiosAdapter({
  baseURL: (process.env.NEXT_PUBLIC_TOTAL_IUVA_URL ?? '').trim(),
});
