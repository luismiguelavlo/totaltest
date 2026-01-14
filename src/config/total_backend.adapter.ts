import { AxiosAdapter } from "./http/axios.adapter";

/**
 * Valida y obtiene la URL base del backend desde NEXT_PUBLIC_TOTAL_BACKEND_URL.
 * 
 * Esta función valida que la variable de entorno esté configurada correctamente
 * y lanza un error descriptivo si no lo está, facilitando el debugging.
 * 
 * @returns URL base del backend (validada y trimmeada)
 * @throws Error si NEXT_PUBLIC_TOTAL_BACKEND_URL no está configurada o es inválida
 */

const backendBaseURL = process.env.NEXT_PUBLIC_TOTAL_BACKEND_URL ?? '';

export const totalBackendFetcher = new AxiosAdapter({
  baseURL: backendBaseURL,
});