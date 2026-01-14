/**
 * Utilidad para obtener el origin público correcto para redirecciones
 * 
 * Prioridad:
 * 1. Variable de entorno NEXT_PUBLIC_TOTAL_URL - configuración explícita (más confiable)
 * 2. Headers de proxy (X-Forwarded-Host, X-Forwarded-Proto) - para Kubernetes/OpenShift
 * 3. requestUrl.origin - fallback para desarrollo local
 * 
 * @param request - Request object
 * @param requestUrl - URL parseada del request
 * @returns Origin público para redirecciones
 */
export const getPublicOrigin = (request: Request, requestUrl: URL): string => {
  // 1. Verificar variable de entorno (más confiable en producción)
  const publicUrl = process.env.NEXT_PUBLIC_TOTAL_URL;
  if (publicUrl) {
    try {
      const url = new URL(publicUrl);
      return url.origin;
    } catch {
      // Si no es una URL válida, continuar con otros métodos
    }
  }

  // 2. Verificar headers de proxy (más confiable en Kubernetes/OpenShift)
  const forwardedHost = request.headers.get('x-forwarded-host');
  const forwardedProto = request.headers.get('x-forwarded-proto') ?? 'https';
  
  if (forwardedHost) {
    return `${forwardedProto}://${forwardedHost}`;
  }
  
  // 3. Fallback a requestUrl.origin (funciona en desarrollo local)
  return requestUrl.origin;
};

/**
 * Obtiene el dominio de la cookie basado en la URL del backend
 * 
 * @param backendUrl - URL del backend
 * @returns Dominio de la cookie o undefined si es localhost
 */
export const getCookieDomain = (backendUrl: string): string | undefined => {
  if (process.env.NODE_ENV === 'development') {
    return undefined; // No establecer domain en localhost
  }
  
  try {
    const url = new URL(backendUrl);
    const hostname = url.hostname;
    
    // Si el backend está en un subdominio, usar el dominio raíz
    // Ejemplo: apitotalapp.sycpruebas.com → .sycpruebas.com
    const parts = hostname.split('.');
    if (parts.length >= 2) {
      const rootDomain = `.${parts.slice(-2).join('.')}`;
      return rootDomain;
    }
    
    return hostname;
  } catch {
    return undefined;
  }
};

