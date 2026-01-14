import { NextResponse } from 'next/server';
import { clearCachedAuth } from '@/lib/middleware/backend-auth-check';
import { getCookieDomain } from '@/utils/get-public-origin';

/**
 * API route para limpiar todas las cookies de autenticación
 *
 * Como las cookies son httpOnly, no se pueden eliminar desde JavaScript.
 * Esta ruta permite limpiarlas desde el cliente.
 *
 * Limpia:
 * - backend-auth-check (cookie del middleware)
 * - access_token (cookie del backend)
 * - Cookies de Supabase (sb-*)
 */
export async function POST(request: Request) {
  const response = NextResponse.json({ success: true });

  // 1. Limpiar cookie del middleware
  clearCachedAuth(response);

  // 2. Limpiar cookie access_token del backend
  const backendUrl = process.env.NEXT_PUBLIC_TOTAL_BACKEND_URL;
  const cookieDomain = backendUrl ? getCookieDomain(backendUrl) : undefined;

  const cookieOptions: {
    expires: Date;
    path: string;
    httpOnly: boolean;
    secure: boolean;
    sameSite: 'lax' | 'strict' | 'none';
    domain?: string;
  } = {
    expires: new Date(0), // Fecha en el pasado para eliminar
    path: '/',
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
  };

  if (cookieDomain) {
    cookieOptions.domain = cookieDomain;
  }

  // Eliminar access_token
  response.cookies.set('access_token', '', cookieOptions);

  // 3. Limpiar cookies de Supabase (sb-*)
  // Supabase usa cookies con prefijo sb- seguido del project ID
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (supabaseUrl) {
    try {
      // Extraer project ID de la URL de Supabase
      const urlRegex = /https?:\/\/([^.]+)\.supabase\.co/;
      const urlMatch = urlRegex.exec(supabaseUrl);
      if (urlMatch) {
        const projectId = urlMatch[1];
        const supabaseCookieName = `sb-${projectId}-auth-token`;

        // Eliminar cookie de Supabase
        response.cookies.set(supabaseCookieName, '', {
          expires: new Date(0),
          path: '/',
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'lax',
        });
      }
    } catch {
      // Si falla, continuar - no es crítico
    }
  }

  // 4. SIEMPRE intentar llamar al endpoint de logout del backend
  // Esto asegura que la sesión se invalide en el servidor, incluso si:
  // - Las cookies están expiradas pero hay una sesión activa en el backend
  // - No hay access_token en las cookies pero el backend tiene una sesión
  // - Las cookies fueron eliminadas pero el backend aún tiene la sesión activa
  const cookieHeader = request.headers.get('cookie') ?? '';

  if (backendUrl) {
    try {
      const baseUrl = backendUrl.replace(/\/$/, '');
      const backendLogoutUrl = `${baseUrl}/auth/logout`;

      // Llamar al endpoint de logout del backend
      // Enviar las cookies que existan (pueden estar vacías o expiradas)
      // El backend manejará el caso donde no hay sesión válida
      await fetch(backendLogoutUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: cookieHeader, // Enviar cookies aunque estén vacías o expiradas
        },
        credentials: 'include',
      });
    } catch {
      // Si falla, no es crítico - las cookies ya fueron eliminadas
      // El backend puede no estar disponible o la sesión ya estaba expirada
    }
  }

  return response;
}
