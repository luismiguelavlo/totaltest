/**
 * API Route para verificar si el usuario tiene acceso a /login-options
 * Lee la cookie httpOnly establecida por verify-login-access
 * 
 * ✅ Incluye rate limiting
 */

import { NextRequest, NextResponse } from 'next/server';
import { checkRateLimit, getClientIP, RATE_LIMIT_CONFIGS } from '@/lib/rate-limit';

const COOKIE_NAME = 'login-access-granted';

export async function GET(request: NextRequest) {
  try {
    // Rate limiting - 30 requests por minuto
    const clientIP = getClientIP(request);
    const rateLimitResult = checkRateLimit(`check-login-access:${clientIP}`, RATE_LIMIT_CONFIGS.normal);
    
    if (!rateLimitResult.success) {
      return NextResponse.json(
        { hasAccess: false, error: 'Demasiadas peticiones' },
        { 
          status: 429,
          headers: {
            'Retry-After': String(rateLimitResult.resetIn),
          }
        }
      );
    }

    const accessGranted = request.cookies.get(COOKIE_NAME);

    if (accessGranted && accessGranted.value === 'true') {
      return NextResponse.json(
        { hasAccess: true },
        { status: 200 }
      );
    }

    return NextResponse.json(
      { hasAccess: false },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      { hasAccess: false, error: 'Error al verificar acceso' },
      { status: 500 }
    );
  }
}

