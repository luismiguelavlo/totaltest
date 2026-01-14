import { AxiosAdapter } from "./http/axios.adapter";

/**
 * Adapter HTTP para la API de IA.
 *
 * Usa directamente la URL configurada en NEXT_PUBLIC_TOTAL_IA_URL.
 * La validación de la variable se deja a nivel de entorno/pipeline.
 */


export const totalAIFetcher = new AxiosAdapter({
  baseURL: (process.env.NEXT_PUBLIC_TOTAL_IA_URL ?? "").trim(),
})

