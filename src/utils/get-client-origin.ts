/**
 * Obtiene la URL pública correcta para redirecciones OAuth en el cliente
 * Prioridad:
 * 1. Variable de entorno NEXT_PUBLIC_TOTAL_URL - configuración explícita (más confiable en producción)
 * 2. globalThis.window.location.origin - fallback para desarrollo local
 *
 * @returns Origin público para redirecciones OAuth
 * @throws Error si no se puede determinar el origin (no debería ocurrir en el cliente)
 */
export const getClientOrigin = (): string => {
  // 1. Verificar variable de entorno (más confiable en producción)
  const publicUrl = process.env.NEXT_PUBLIC_TOTAL_URL;
  if (publicUrl) {
    try {
      const url = new URL(publicUrl);
      const origin = url.origin;
      if (origin && origin !== 'null') {
        return origin;
      }
    } catch (error) {
      // Si no es una URL válida, continuar con el fallback
      console.warn('NEXT_PUBLIC_TOTAL_URL no es una URL válida:', publicUrl);
    }
  }

  // 2. Fallback a globalThis.window.location.origin (funciona en desarrollo local)
  if (typeof window !== 'undefined' && window.location) {
    const origin = window.location.origin;
    if (origin && origin !== 'null') {
      return origin;
    }
  }

  // ✅ CRÍTICO: Lanzar error explícito si no se puede determinar el origin
  // Esto previene redirecciones OAuth fallidas silenciosamente
  const error = new Error(
    'No se pudo determinar el origin del cliente. ' +
    'Verifica que NEXT_PUBLIC_TOTAL_URL esté configurado correctamente o que window.location.origin esté disponible.'
  );
  console.error('Error en getClientOrigin:', error);
  throw error;
};
