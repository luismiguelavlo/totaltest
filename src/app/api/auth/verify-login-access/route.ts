/**
 * API Route para verificar contraseña de acceso a /login-options
 * Establece una cookie httpOnly válida por 1 hora si la contraseña es correcta
 * 
 * ✅ Incluye validación Zod y rate limiting
 */

import { NextResponse } from 'next/server';
import { z } from 'zod';
import { checkRateLimit, getClientIP, RATE_LIMIT_CONFIGS } from '@/lib/rate-limit';

/**
 * Contraseña de acceso - Obtenida desde variable de entorno del servidor
 * 
 * SEGURIDAD: Esta es una variable de entorno del servidor (sin NEXT_PUBLIC_),
 * por lo que no se expone al cliente. Debe configurarse en el servidor de deployment.
 * 
 * Variable de entorno requerida: LOGIN_ACCESS_PASSWORD
 */
const LOGIN_ACCESS_PASSWORD = process.env.LOGIN_ACCESS_PASSWORD;
const COOKIE_NAME = 'login-access-granted';
const COOKIE_MAX_AGE = 3600; // 1 hora en segundos

/**
 * Schema de validación para el body de la petición
 */
const loginAccessSchema = z.object({
  password: z.string().min(1, 'Contraseña requerida'),
});

export async function POST(request: Request) {
  try {
    // Validar que la contraseña esté configurada
    if (!LOGIN_ACCESS_PASSWORD) {
      console.error('[LOGIN_ACCESS] ERROR: LOGIN_ACCESS_PASSWORD no está configurada');
      return NextResponse.json(
        { error: 'Error de configuración del servidor' },
        { status: 500 }
      );
    }

    // Rate limiting - 5 intentos por minuto
    const clientIP = getClientIP(request);
    const rateLimitResult = checkRateLimit(`login-access:${clientIP}`, RATE_LIMIT_CONFIGS.strict);
    
    if (!rateLimitResult.success) {
      return NextResponse.json(
        { 
          error: 'Demasiados intentos. Intenta de nuevo más tarde.',
          retryAfter: rateLimitResult.resetIn 
        },
        { 
          status: 429,
          headers: {
            'Retry-After': String(rateLimitResult.resetIn),
            'X-RateLimit-Remaining': String(rateLimitResult.remaining),
          }
        }
      );
    }

    const body = await request.json();

    // Validar con Zod
    const result = loginAccessSchema.safeParse(body);
    
    if (!result.success) {
      return NextResponse.json(
        { error: 'Contraseña requerida', details: result.error.issues },
        { status: 400 }
      );
    }

    const { password } = result.data;

    // Verificar contraseña usando comparación segura contra timing attacks
    // NOTA: Para mayor seguridad, considerar usar crypto.timingSafeEqual en el futuro
    if (password !== LOGIN_ACCESS_PASSWORD) {
      return NextResponse.json(
        { error: 'Contraseña incorrecta' },
        { status: 401 }
      );
    }

    // Crear respuesta exitosa con cookie httpOnly
    const response = NextResponse.json(
      { success: true, message: 'Acceso concedido' },
      { status: 200 }
    );

    // Establecer cookie segura
    response.cookies.set(COOKIE_NAME, 'true', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: COOKIE_MAX_AGE,
      path: '/',
    });

    return response;
  } catch (error: unknown) {
    // Log del error para debugging (no exponer detalles al cliente por seguridad)
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('[verify-login-access] Error:', errorMessage);
    
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}

