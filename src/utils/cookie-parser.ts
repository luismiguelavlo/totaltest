/**
 * Utilidad para parsear headers Set-Cookie del backend
 * y convertirlos en formato compatible con Next.js cookies.set()
 */

import { NextResponse } from 'next/server';
import type { ResponseCookie } from 'next/dist/compiled/@edge-runtime/cookies';

/**
 * Normaliza el dominio de una cookie para compartir entre subdominios
 *
 * @param domain - Dominio original de la cookie
 * @returns Dominio normalizado (ej: .sycpruebas.com) o el original si no se puede normalizar
 */
function normalizeCookieDomain(domain: string): string | null {
  // Si ya tiene el formato correcto (.dominio.com), devolverlo
  if (domain.startsWith('.')) {
    return domain;
  }

  // Si es localhost, no normalizar
  if (domain.includes('localhost')) {
    return null;
  }

  // Extraer el dominio raíz (últimos 2 segmentos)
  // Ejemplo: apitotalapp.sycpruebas.com → .sycpruebas.com
  const parts = domain.split('.');
  if (parts.length >= 2) {
    const rootDomain = `.${parts.slice(-2).join('.')}`;
    return rootDomain;
  }

  return null;
}

interface CookieOptions {
  path?: string;
  domain?: string;
  expires?: Date;
  httpOnly?: boolean;
  secure?: boolean;
  sameSite?: string;
  maxAge?: number;
}

/**
 * Procesa la opción path de una cookie
 */
function processPathOption(trimmed: string, options: CookieOptions): void {
  if (trimmed.toLowerCase().startsWith('path=')) {
    options.path = trimmed.substring(5);
  }
}

/**
 * Procesa la opción domain de una cookie
 */
function processDomainOption(trimmed: string, options: CookieOptions): void {
  if (!trimmed.toLowerCase().startsWith('domain=')) {
    return;
  }

  const domain = trimmed.substring(7);
  // Solo establecer domain si no es localhost
  if (!domain || domain.includes('localhost')) {
    return;
  }

  // ⚠️ IMPORTANTE: Normalizar el dominio para compartir cookies entre subdominios
  // Si el backend envía domain=apitotalapp.sycpruebas.com o domain=totalapp.sycpruebas.com,
  // lo normalizamos a domain=.sycpruebas.com para que funcione en ambos subdominios
  // Ejemplo: apitotalapp.sycpruebas.com → .sycpruebas.com
  const normalizedDomain = normalizeCookieDomain(domain);
  options.domain = normalizedDomain ?? domain;
}

/**
 * Procesa la opción expires de una cookie
 */
function processExpiresOption(trimmed: string, options: CookieOptions): void {
  if (trimmed.toLowerCase().startsWith('expires=')) {
    options.expires = new Date(trimmed.substring(8));
  }
}

/**
 * Procesa la opción httpOnly de una cookie
 */
function processHttpOnlyOption(trimmed: string, options: CookieOptions): void {
  if (trimmed.toLowerCase() === 'httponly') {
    options.httpOnly = true;
  }
}

/**
 * Procesa la opción secure de una cookie
 */
function processSecureOption(trimmed: string, options: CookieOptions): void {
  if (trimmed.toLowerCase() === 'secure') {
    options.secure = true;
  }
}

/**
 * Procesa la opción sameSite de una cookie
 */
function processSameSiteOption(trimmed: string, options: CookieOptions): void {
  if (trimmed.toLowerCase().startsWith('samesite=')) {
    options.sameSite = trimmed.substring(9).toLowerCase();
  }
}

/**
 * Procesa la opción max-age de una cookie
 */
function processMaxAgeOption(trimmed: string, options: CookieOptions): void {
  if (trimmed.toLowerCase().startsWith('max-age=')) {
    const maxAge = Number.parseInt(trimmed.substring(8), 10);
    if (!Number.isNaN(maxAge)) {
      options.maxAge = maxAge;
    }
  }
}

/**
 * Procesa una parte de la cookie y actualiza las opciones
 */
function processCookiePart(part: string, options: CookieOptions): void {
  const trimmed = part.trim();
  processPathOption(trimmed, options);
  processDomainOption(trimmed, options);
  processExpiresOption(trimmed, options);
  processHttpOnlyOption(trimmed, options);
  processSecureOption(trimmed, options);
  processSameSiteOption(trimmed, options);
  processMaxAgeOption(trimmed, options);
}

/**
 * Parsea un header Set-Cookie y extrae nombre, valor y opciones
 * Función interna usada solo por propagateBackendCookies
 *
 * @param cookieString - String del header Set-Cookie
 * @returns Objeto con name, value y options, o null si hay error
 */
function parseSetCookieHeader(cookieString: string): { name: string; value: string; options: CookieOptions } | null {
  try {
    const parts = cookieString.split(';');
    const [nameValue] = parts[0].split('=');
    const name = nameValue.trim();
    const value = parts[0].substring(name.length + 1);

    const options: CookieOptions = {};
    parts.slice(1).forEach((part) => {
      processCookiePart(part, options);
    });

    return { name, value, options };
  } catch (error) {
    console.error('[Cookie Parser][parseSetCookieHeader] ❌ Error parsing cookie', {
      error: error instanceof Error ? error.message : String(error),
      cookieString: cookieString.substring(0, 200),
    });
    return null;
  }
}

/**
 * Convierte CookieOptions a Partial<ResponseCookie> compatible con Next.js
 */
function convertCookieOptions(options: CookieOptions): Partial<ResponseCookie> {
  const responseCookie: Partial<ResponseCookie> = {};

  if (options.path !== undefined) {
    responseCookie.path = options.path;
  }
  if (options.domain !== undefined) {
    responseCookie.domain = options.domain;
  }
  if (options.expires !== undefined) {
    responseCookie.expires = options.expires;
  }
  if (options.httpOnly !== undefined) {
    responseCookie.httpOnly = options.httpOnly;
  }
  if (options.secure !== undefined) {
    responseCookie.secure = options.secure;
  }
  if (options.maxAge !== undefined) {
    responseCookie.maxAge = options.maxAge;
  }

  // Convertir sameSite a los valores válidos de Next.js
  if (options.sameSite !== undefined) {
    const sameSiteLower = options.sameSite.toLowerCase();
    if (sameSiteLower === 'strict' || sameSiteLower === 'lax' || sameSiteLower === 'none') {
      responseCookie.sameSite = sameSiteLower;
    }
    // Si no es un valor válido, no establecer sameSite (Next.js usará el default)
  }

  return responseCookie;
}

/**
 * Propaga cookies del backend a una respuesta de Next.js
 *
 * @param response - NextResponse donde establecer las cookies
 * @param setCookieHeaders - Array de headers Set-Cookie del backend
 */
export function propagateBackendCookies(response: NextResponse, setCookieHeaders: string[]): void {
  let successCount = 0;
  let errorCount = 0;

  setCookieHeaders.forEach((cookieString, index) => {
    const parsed = parseSetCookieHeader(cookieString);
    if (parsed) {
      const cookieOptions = convertCookieOptions(parsed.options);

      try {
        response.cookies.set(parsed.name, parsed.value, cookieOptions);
        successCount++;
      } catch (error) {
        errorCount++;
        console.error('[Cookie Parser][propagateBackendCookies] ❌ Error setting cookie', {
          index,
          name: parsed.name,
          error: error instanceof Error ? error.message : String(error),
        });
      }
    } else {
      errorCount++;
      console.error('[Cookie Parser][propagateBackendCookies] ❌ Failed to parse cookie', {
        index,
        cookieString: cookieString.substring(0, 200),
      });
    }
  });
}
