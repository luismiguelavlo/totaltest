/**
 * Backend Authentication Check API Endpoint
 * Verifies if user has a valid backend session by checking /auth/me
 * Used by middleware to protect routes when user authenticates via code verification
 *
 * This endpoint acts as a lightweight check for backend authentication
 * without requiring Supabase session.
 *
 * Incluye rate limiting
 */

import { NextRequest, NextResponse } from 'next/server';
import { setCachedAuth, clearCachedAuth } from '@/lib/middleware/backend-auth-check';
import { checkRateLimit, getClientIP, RATE_LIMIT_CONFIGS } from '@/lib/rate-limit';

/**
 * GET /api/auth/check-backend
 * Checks if user has valid backend session by calling /auth/me
 *
 * Setea una cookie con el resultado para que el middleware pueda leerla
 * en requests subsecuentes sin hacer fetch adicional.
 *
 * @param request - Next.js request object with cookies
 * @returns JSON response with authenticated status y cookie de cache
 */
export async function GET(request: NextRequest): Promise<NextResponse> {
  // Rate limiting - 30 requests por minuto
  const clientIP = getClientIP(request);
  const rateLimitResult = checkRateLimit(`check-backend:${clientIP}`, RATE_LIMIT_CONFIGS.normal);

  if (!rateLimitResult.success) {
    console.warn(
      '[API][check-backend] Rate limit exceeded',
      JSON.stringify({
        ip: clientIP,
        resetIn: rateLimitResult.resetIn,
      })
    );
    return NextResponse.json(
      { authenticated: false, error: 'Demasiadas peticiones' },
      {
        status: 429,
        headers: {
          'Retry-After': String(rateLimitResult.resetIn),
        },
      }
    );
  }

  const backendUrl = process.env.NEXT_PUBLIC_TOTAL_BACKEND_URL;

  if (!backendUrl) {
    console.error(
      '[API][check-backend] Missing NEXT_PUBLIC_TOTAL_BACKEND_URL env',
      JSON.stringify({
        path: request.nextUrl?.pathname,
      })
    );
    const response = NextResponse.json({ authenticated: false, error: 'Backend URL not configured' }, { status: 500 });
    // Limpiar cache si hay error de configuración
    clearCachedAuth(response);
    return response;
  }

  try {
    const cookieHeader = request.headers.get('cookie') ?? '';
    const baseUrl = backendUrl.replace(/\/$/, '');
    const endpoint = `${baseUrl}/auth/me`;

    const backendResponse = await fetch(endpoint, {
      method: 'GET',
      headers: {
        Cookie: cookieHeader,
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      cache: 'no-store',
    });

    const authenticated = backendResponse.ok;

    // Crear response con resultado
    const response = NextResponse.json({ authenticated }, { status: 200 });

    // Setear cookie de cache para que el middleware la lea
    setCachedAuth(response, authenticated);

    return response;
  } catch (error) {
    // En caso de error, retornar no autenticado y limpiar cache
    const response = NextResponse.json(
      {
        authenticated: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 200 }
    );

    // Limpiar cache en caso de error
    clearCachedAuth(response);

    console.error(
      '[API][check-backend] Error calling backend /auth/me',
      JSON.stringify({
        message: error instanceof Error ? error.message : String(error),
      })
    );

    return response;
  }
}
