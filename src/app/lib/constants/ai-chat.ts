/**
 * Constantes compartidas para el chat de IA
 */

/**
 * Palabras clave para detectar consultas sobre impuestos vehiculares
 *
 * Solo se activa cuando el asistente SOLICITA EXPLÍCITAMENTE la placa para consultar vigencias.
 * Frases muy específicas para evitar activaciones innecesarias.
 */
export const TAXES_KEYWORDS = [
  'proporciona el número de placa',
  'número de placa de tu vehículo',
  'necesito tu placa para consultar',
  'dame tu placa para verificar',
  'ingresa tu placa para consultar',
] as const;

/**
 * Delay para simulación de consulta de impuestos
 */
export const TAXES_LOOKUP_DELAY = 2000; // 2 segundos
