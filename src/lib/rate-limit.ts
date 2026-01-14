/**
 * Rate Limiting Utility
 * 
 * Implementación simple de rate limiting en memoria para API routes.
 * Para producción con múltiples instancias, considerar Upstash Redis.
 * 
 * @module RateLimit
 */

interface RateLimitEntry {
  count: number;
  resetTime: number;
}

const rateLimitStore = new Map<string, RateLimitEntry>();

interface RateLimitConfig {
  /** Número máximo de requests permitidos */
  limit: number;
  /** Ventana de tiempo en segundos */
  windowSeconds: number;
}

interface RateLimitResult {
  success: boolean;
  remaining: number;
  resetIn: number;
}

/**
 * Verifica si una IP/key ha excedido el límite de requests
 * 
 * @param key - Identificador único (IP, userId, etc.)
 * @param config - Configuración de límites
 * @returns Resultado con success, remaining y resetIn
 * 
 * @example
 * ```typescript
 * const result = checkRateLimit(ip, { limit: 10, windowSeconds: 60 });
 * if (!result.success) {
 *   return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
 * }
 * ```
 */
export const checkRateLimit = (
  key: string,
  config: RateLimitConfig
): RateLimitResult => {
  const now = Date.now();
  const entry = rateLimitStore.get(key);

  // Limpiar entradas expiradas periódicamente
  if (rateLimitStore.size > 10000) {
    cleanupExpiredEntries();
  }

  // Si no hay entrada o expiró, crear nueva
  if (!entry || now > entry.resetTime) {
    const resetTime = now + config.windowSeconds * 1000;
    rateLimitStore.set(key, { count: 1, resetTime });
    return {
      success: true,
      remaining: config.limit - 1,
      resetIn: config.windowSeconds,
    };
  }

  // Incrementar contador
  entry.count++;
  rateLimitStore.set(key, entry);

  const remaining = Math.max(0, config.limit - entry.count);
  const resetIn = Math.ceil((entry.resetTime - now) / 1000);

  return {
    success: entry.count <= config.limit,
    remaining,
    resetIn,
  };
};

/**
 * Limpia entradas expiradas del store
 */
const cleanupExpiredEntries = (): void => {
  const now = Date.now();
  for (const [key, entry] of rateLimitStore.entries()) {
    if (now > entry.resetTime) {
      rateLimitStore.delete(key);
    }
  }
};

/**
 * Obtiene la IP del request
 */
export const getClientIP = (request: Request): string => {
  const forwarded = request.headers.get('x-forwarded-for');
  const realIP = request.headers.get('x-real-ip');
  
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  
  if (realIP) {
    return realIP;
  }
  
  return 'unknown';
};

/**
 * Configuraciones predefinidas de rate limiting
 */
export const RATE_LIMIT_CONFIGS = {
  /** Estricto: 5 requests por minuto (para login, etc.) */
  strict: { limit: 5, windowSeconds: 60 },
  /** Normal: 30 requests por minuto */
  normal: { limit: 30, windowSeconds: 60 },
  /** Relajado: 100 requests por minuto */
  relaxed: { limit: 100, windowSeconds: 60 },
} as const;

