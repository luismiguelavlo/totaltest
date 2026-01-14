/**
 * Constantes de tiempo para la aplicación
 *
 * Centraliza todas las constantes relacionadas con tiempo, delays,
 * timeouts y cooldowns para evitar "magic numbers" en el código.
 *
 * @module TimeConstants
 * @since 1.0.0
 */

/**
 * Constantes de tiempo en segundos
 */
export const TIME_SECONDS = {
  /** Cooldown para reenvío de código de verificación */
  RESEND_CODE_COOLDOWN: 60,
  /** Una hora en segundos */
  ONE_HOUR: 3600,
  /** Un día en segundos */
  ONE_DAY: 24 * 3600,
} as const;

/**
 * Constantes de tiempo en milisegundos
 */
export const TIME_MS = {
  /** Cooldown para reenvío de código de verificación (en ms) */
  RESEND_CODE_COOLDOWN: TIME_SECONDS.RESEND_CODE_COOLDOWN * 1000,
  /** Timeout para operaciones OAuth (5 minutos) */
  OAUTH_TIMEOUT: 5 * 60 * 1000,
  /** Intervalo para verificación de validación */
  VALIDATION_CHECK_INTERVAL: 100,
  /** Una hora en milisegundos */
  ONE_HOUR: TIME_SECONDS.ONE_HOUR * 1000,
  /** Un día en milisegundos */
  ONE_DAY: TIME_SECONDS.ONE_DAY * 1000,
  /** Cache expiry para entidades (5 minutos) */
  CACHE_EXPIRY: 5 * 60 * 1000,
  /** Cache expiry para payment calendar (5 minutos) */
  PAYMENT_CALENDAR_CACHE_EXPIRY: 5 * 60 * 1000,
  /** Chat expiry time (15 minutos) */
  CHAT_EXPIRY: 15 * 60 * 1000,
  /** Storage TTL para detección de desktop (24 horas) */
  STORAGE_TTL: TIME_SECONDS.ONE_DAY * 1000,
} as const;
