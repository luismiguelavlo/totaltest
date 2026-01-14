/**
 * OAuth callback route handler
 * Handles the redirect from Supabase OAuth (Google, Facebook, etc.)
 * Distinguishes between new users and existing users
 */

import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';
import { detectOAuthProvider } from '@/utils/oauth-provider';
import { propagateBackendCookies } from '@/utils/cookie-parser';
import { getPublicOrigin } from '@/utils/get-public-origin';
import { GetUserProfileResponseDTO } from '@/infraestructure/interfaces/auth-profile-response.interface';

// ✅ CRÍTICO: Forzar renderizado dinámico para evitar problemas de caché con OAuth
// Esto previene que Next.js cachee respuestas y reutilice códigos OAuth
// Sin esto, el callback puede fallar en producción o con múltiples usuarios
export const dynamic = 'force-dynamic';

/**
 * Configuración de retry para sincronización OAuth
 * - INITIAL_DELAY_MS: Delay inicial después del exchange (permite que Supabase propague el token)
 * - MAX_RETRIES: Número máximo de reintentos
 * - RETRY_DELAYS_MS: Delays entre reintentos (backoff exponencial)
 */
const OAUTH_SYNC_CONFIG = {
  INITIAL_DELAY_MS: 500,
  MAX_RETRIES: 3,
  RETRY_DELAYS_MS: [300, 600, 1200],
} as const;

/**
 * Helper: Delay asíncrono
 * @param ms - Milisegundos a esperar
 */
const delay = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

// Helper: Obtener URL del endpoint de sincronización
const getSyncEndpoint = (): string | null => {
  const backendUrl = process.env.NEXT_PUBLIC_TOTAL_BACKEND_URL;
  if (!backendUrl) {
    return null;
  }
  const baseUrl = backendUrl.replace(/\/$/, '');
  return `${baseUrl}/auth/oauth/sync`;
};

/**
 * Helper: Realizar una única petición de sincronización
 * @param syncEndpoint - URL del endpoint de sync
 * @param accessToken - Token de acceso de Supabase
 * @returns Response o null si falla
 */
const performSyncRequest = async (syncEndpoint: string, accessToken: string): Promise<Response | null> => {
  try {
    const response = await fetch(syncEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ accessToken }),
    });
    return response;
  } catch (error) {
    return null;
  }
};

/**
 * Helper: Consultar perfil del usuario desde el backend
 *
 * @param cookies - Cookies del backend obtenidas del sync
 * @returns Perfil del usuario o null si falla
 */
const getUserProfileFromBackend = async (cookies: string[]): Promise<GetUserProfileResponseDTO | null> => {
  const backendUrl = process.env.NEXT_PUBLIC_TOTAL_BACKEND_URL;
  if (!backendUrl) {
    return null;
  }

  const baseUrl = backendUrl.replace(/\/$/, '');
  const profileEndpoint = `${baseUrl}/auth/me`;

  try {
    // Construir header Cookie con las cookies del sync
    const cookieHeader = cookies.join('; ');

    const response = await fetch(profileEndpoint, {
      method: 'GET',
      headers: {
        Cookie: cookieHeader,
      },
      credentials: 'include',
    });

    if (!response.ok) {
      return null;
    }

    const profile = (await response.json()) as GetUserProfileResponseDTO;
    return profile;
  } catch (error) {
    return null;
  }
};

/**
 * Helper: Sincronizar sesión con backend usando retry con backoff exponencial
 *
 * Implementa reintentos automáticos para manejar race conditions donde
 * Supabase aún no ha propagado el token cuando el backend intenta validarlo.
 *
 * @param accessToken - Token de acceso de Supabase
 * @param origin - URL base para redirección
 * @returns Objeto con NextResponse y cookies establecidas, o null si todos los reintentos fallan
 */
const syncSessionWithBackend = async (
  accessToken: string,
  origin: string
): Promise<{ response: NextResponse; cookies: string[] } | null> => {
  const syncEndpoint = getSyncEndpoint();
  if (!syncEndpoint) {
    return null;
  }

  // Intentar sincronización con retry
  for (let attempt = 0; attempt <= OAUTH_SYNC_CONFIG.MAX_RETRIES; attempt++) {
    // Delay antes del reintento (excepto en el primer intento)
    if (attempt > 0) {
      const retryDelay = OAUTH_SYNC_CONFIG.RETRY_DELAYS_MS[attempt - 1] ?? 1000;
      await delay(retryDelay);
    }

    const syncResponse = await performSyncRequest(syncEndpoint, accessToken);

    // Si fetch falló completamente, reintentar
    if (!syncResponse) {
      continue;
    }

    // ✅ CRÍTICO: Detectar error 429 (rate limit) y detener retries inmediatamente
    if (syncResponse.status === 429) {
      return null;
    }

    // Si la respuesta es exitosa, procesar cookies
    if (syncResponse.ok) {
      const setCookieHeaders = syncResponse.headers.getSetCookie();
      const cookieStrings: string[] = [];

      if (setCookieHeaders && setCookieHeaders.length > 0) {
        // Extraer las cookies como strings para usarlas en la consulta del perfil
        setCookieHeaders.forEach((cookie) => {
          // Formato: "name=value; Path=/; HttpOnly; SameSite=Lax"
          const match = /^([^=]+)=([^;]+)/.exec(cookie);
          if (match) {
            cookieStrings.push(`${match[1]}=${match[2]}`);
          }
        });
      }

      // Crear response (aún no redirigir, primero verificar perfil)
      const response = NextResponse.next();
      if (setCookieHeaders && setCookieHeaders.length > 0) {
        propagateBackendCookies(response, setCookieHeaders);
      }

      return { response, cookies: cookieStrings };
    }

    // Si es error 401 (token inválido/expirado), reintentar - puede ser race condition
    if (syncResponse.status === 401) {
      continue;
    }

    // Para otros errores (4xx, 5xx), no reintentar
    return null;
  }

  // Todos los reintentos fallaron
  return null;
};

/**
 * Helper: Verificar si el usuario tiene perfil completado (document_number)
 *
 * Consulta el perfil del usuario desde el backend y verifica si tiene document_number.
 *
 * @param cookies - Cookies del backend obtenidas del sync
 * @param origin - URL base para redirección
 * @returns true si tiene document_number, false en caso contrario
 */
const checkUserProfileCompleted = async (cookies: string[], origin: string): Promise<boolean> => {
  const profile = await getUserProfileFromBackend(cookies);

  if (!profile) {
    return false;
  }

  const hasDocumentNumber = !!profile.profile?.documentNumber && profile.profile.documentNumber.trim() !== '';

  return hasDocumentNumber;
};

// ⚠️ NOTA: La función handleExistingUser fue eliminada.
// La lógica ahora está en processAuthCode que verifica document_number directamente.

// Helper: Manejar nuevo usuario
const handleNewUser = (provider: string, origin: string): NextResponse => {
  const registrationUrl = `${origin}/register?provider=${provider}&mode=social`;
  return NextResponse.redirect(registrationUrl);
};

// Helper: Procesar código de autenticación
const processAuthCode = async (code: string, origin: string): Promise<NextResponse> => {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    return NextResponse.redirect(`${origin}/login-options?error=auth_failed`);
  }

  if (!data.user) {
    return NextResponse.redirect(`${origin}/login-options?error=no_user`);
  }

  const provider = detectOAuthProvider(data.user);

  // ✅ NUEVA LÓGICA: Sincronizar primero con el backend
  // Luego verificar si tiene document_number en la base de datos
  // Si tiene document_number → perfil completado → /general
  // Si NO tiene document_number → perfil incompleto → /register

  if (!data.session?.access_token) {
    return NextResponse.redirect(`${origin}/login-options?error=no_token`);
  }

  // Delay inicial para permitir que Supabase propague el token
  await delay(OAUTH_SYNC_CONFIG.INITIAL_DELAY_MS);

  // Sincronizar con el backend
  const syncResult = await syncSessionWithBackend(data.session.access_token, origin);

  if (!syncResult) {
    // Si la sincronización falla, tratar como usuario nuevo (requiere registro)
    return handleNewUser(provider, origin);
  }

  // Verificar si el usuario tiene perfil completado (document_number)
  const profileCompleted = await checkUserProfileCompleted(syncResult.cookies, origin);

  if (profileCompleted) {
    // ✅ MEJORA: Agregar query parameter para indicar que el sync se completó
    const redirectUrl = new URL(`${origin}/general`);
    redirectUrl.searchParams.set('oauth_sync', 'completed');

    const response = NextResponse.redirect(redirectUrl.toString());

    // Propagar cookies al response final
    const setCookieHeaders = syncResult.response.headers.getSetCookie();
    if (setCookieHeaders && setCookieHeaders.length > 0) {
      propagateBackendCookies(response, setCookieHeaders);
    }

    return response;
  }

  return handleNewUser(provider, origin);
};

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get('code');
  const errorParam = requestUrl.searchParams.get('error');
  const origin = getPublicOrigin(request, requestUrl);

  if (errorParam) {
    return NextResponse.redirect(`${origin}/login-options?error=${errorParam}`);
  }

  if (code) {
    return processAuthCode(code, origin);
  }

  return NextResponse.redirect(`${origin}/login-options?error=no_code`);
}
