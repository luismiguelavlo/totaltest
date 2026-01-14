/**
 * Sign-out route handler
 * Handles user logout and redirects to login page
 * - Signs out from Supabase
 * - Optionally calls backend logout endpoint
 * - Redirects to login-options
 */

import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { propagateBackendCookies } from '@/utils/cookie-parser'
import { getPublicOrigin, getCookieDomain } from '@/utils/get-public-origin'

export async function POST(request: Request) {
  const requestUrl = new URL(request.url);
  const origin = getPublicOrigin(request, requestUrl);
  
  const cookieHeader = request.headers.get('cookie') ?? '';
  const hasAccessToken = cookieHeader.includes('access_token=');

  const supabase = await createClient()

  // Sign out the user from Supabase
  try {
    await supabase.auth.signOut();
  } catch (error: unknown) {
    // Continuar con el proceso aunque falle Supabase, pero loggear el error
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.warn('[signout] Supabase signOut failed:', errorMessage);
  }

  // Crear respuesta de redirección
  let response = NextResponse.redirect(`${origin}/login-options`);

  // Función helper para eliminar la cookie access_token
  const deleteAccessTokenCookie = () => {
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

    response.cookies.set('access_token', '', cookieOptions);
  };

  // SIEMPRE eliminar la cookie access_token cuando hay providers
  if (hasAccessToken) {
    deleteAccessTokenCookie();
  }

  // Optionally call backend logout endpoint to invalidate backend session
  const backendUrl = process.env.NEXT_PUBLIC_TOTAL_BACKEND_URL
  if (backendUrl && hasAccessToken) {
    try {
      const baseUrl = backendUrl.replace(/\/$/, '')
      const backendLogoutUrl = `${baseUrl}/auth/logout`;
      
      // Enviar las cookies de la request original al backend
      const backendResponse = await fetch(backendLogoutUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Cookie': cookieHeader, // Enviar las cookies de la request original
        },
        credentials: 'include',
      });

      // Si el backend también envía Set-Cookie para eliminar, propagarlo
      const setCookieHeaders = backendResponse.headers.getSetCookie();
      if (setCookieHeaders && setCookieHeaders.length > 0) {
        propagateBackendCookies(response, setCookieHeaders);
      }
    } catch (error: unknown) {
      // Silently fail - la cookie ya fue eliminada arriba, pero loggear para debugging
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      console.warn('[signout] Backend logout request failed:', errorMessage);
    }
  }
  
  return response;
}

