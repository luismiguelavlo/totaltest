/**
 * Gestor de tokens específico para la API de IA
 * 
 * Maneja el almacenamiento y recuperación del token JWT
 * específico para la API de inteligencia artificial.
 * 
 * @module Utils
 * @since 1.0.0
 */

interface AITokenInfo {
  token: string;
  expiresAt: number;
}

class AITokenManager {
  private readonly TOKEN_KEY = "total_ai_auth_token";
  private readonly TOKEN_EXPIRY_BUFFER = 5 * 60 * 1000; // 5 minutos antes de expirar

  /**
   * Almacena el token de autenticación de la API de IA
   * 
   * @param token - Token JWT recibido de la API
   * @param expiresIn - Tiempo de expiración en segundos (default: 1800 = 30 minutos)
   */
  setToken(token: string, expiresIn: number = 1800): void {
    try {
      // Solo usar sessionStorage en el cliente
      if (typeof window === "undefined" || typeof sessionStorage === "undefined") {
        return;
      }

      const expiresAt = Date.now() + expiresIn * 1000;
      const tokenInfo: AITokenInfo = {
        token,
        expiresAt,
      };

      // Usar sessionStorage para que se borre al cerrar el navegador
      sessionStorage.setItem(this.TOKEN_KEY, JSON.stringify(tokenInfo));
    } catch (error) {
      console.warn('Error al guardar token de IA en sessionStorage:', error);
    }
  }

  /**
   * Obtiene el token de autenticación de la API de IA si es válido
   * 
   * @returns Token JWT o null si no existe o ha expirado
   */
  getToken(): string | null {
    try {
      // Solo usar sessionStorage en el cliente
      if (typeof window === "undefined" || typeof sessionStorage === "undefined") {
        return null;
      }

      const tokenData = sessionStorage.getItem(this.TOKEN_KEY);
      if (!tokenData) return null;

      const tokenInfo: AITokenInfo = JSON.parse(tokenData);

      // Verificar si el token ha expirado
      if (Date.now() >= tokenInfo.expiresAt - this.TOKEN_EXPIRY_BUFFER) {
        this.clearToken();
        return null;
      }

      return tokenInfo.token;
    } catch (error) {
      console.warn('Error al recuperar token de IA de sessionStorage:', error);
      this.clearToken();
      return null;
    }
  }

  /**
   * Verifica si el token es válido y no ha expirado
   * 
   * @returns true si el token existe y es válido, false en caso contrario
   */
  isTokenValid(): boolean {
    return this.getToken() !== null;
  }

  /**
   * Limpia el token almacenado
   */
  clearToken(): void {
    try {
      // Solo usar sessionStorage en el cliente
      if (typeof window === "undefined" || typeof sessionStorage === "undefined") {
        return;
      }

      sessionStorage.removeItem(this.TOKEN_KEY);
    } catch (error) {
      console.warn('Error al limpiar token de IA de sessionStorage:', error);
    }
  }

  /**
   * Obtiene el tiempo restante del token en segundos
   * 
   * @returns Tiempo restante en segundos, o 0 si no hay token o ha expirado
   */
  getTokenTimeRemaining(): number {
    try {
      // Solo usar sessionStorage en el cliente
      if (typeof window === "undefined" || typeof sessionStorage === "undefined") {
        return 0;
      }

      const tokenData = sessionStorage.getItem(this.TOKEN_KEY);
      if (!tokenData) return 0;

      const tokenInfo: AITokenInfo = JSON.parse(tokenData);
      const timeRemaining = tokenInfo.expiresAt - Date.now();

      return Math.max(0, Math.floor(timeRemaining / 1000));
    } catch (error) {
      console.warn('Error al obtener tiempo restante del token de IA:', error);
      return 0;
    }
  }
}

export const aiTokenManager = new AITokenManager();

