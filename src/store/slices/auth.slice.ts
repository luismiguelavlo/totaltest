import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { UserProfile } from '@/core/entities/auth.entity';
import { checkAuthStatusUseCase } from '@/core/use-cases/auth/check-auth-status.use-case';

type AuthFlag = 'loading' | 'authenticated' | 'unauthenticated' | 'guest' | 'rate_limited';

interface AuthState {
  user: UserProfile | null;
  authState: AuthFlag;
  error: string | null;
  lastChecked: number | null;
  rateLimitRetryAfter: number | null; // Timestamp cuando se puede reintentar después de rate limit
}

const initialState: AuthState = {
  user: null,
  authState: 'loading',
  error: null,
  lastChecked: null,
  rateLimitRetryAfter: null,
};

/**
 * Thunk: verifica /auth/me usando el caso de uso con HttpAdapter inyectado
 * 
 * Este thunk se cachea automáticamente usando lastChecked en el estado.
 * Incluye deduplicación para evitar múltiples peticiones simultáneas.
 * 
 * Solo se ejecuta si:
 * - No hay lastChecked (primera vez)
 * - Han pasado más de 15 segundos desde la última verificación
 * - El estado es 'loading'
 * - No hay una petición pendiente
 */
let pendingCheck: Promise<UserProfile> | null = null;

// Helper: Detectar si un error es 429 (rate limit)
const isRateLimitError = (error: unknown): boolean => {
  if (error && typeof error === 'object') {
    // Verificar si es un AppError con statusCode 429
    if ('statusCode' in error && (error as { statusCode: number }).statusCode === 429) {
      return true;
    }
    // Verificar si es un error de Axios con status 429
    if ('response' in error && error.response && typeof error.response === 'object') {
      const response = error.response as { status?: number };
      if (response.status === 429) {
        return true;
      }
    }
    // Verificar si tiene status 429 directamente
    if ('status' in error && (error as { status: number }).status === 429) {
      return true;
    }
    // Verificar mensaje de error
    if ('message' in error) {
      const message = String((error as { message: unknown }).message);
      if (message.includes('429') || message.includes('Too many requests') || message.includes('rate limit')) {
        return true;
      }
    }
  }
  return false;
};

// Helper: Extraer Retry-After del error o usar default
const getRetryAfter = (error: unknown, defaultSeconds: number = 60): number => {
  if (error && typeof error === 'object') {
    // Verificar headers de Axios
    if ('response' in error && error.response && typeof error.response === 'object') {
      const response = error.response as { headers?: { 'retry-after'?: string; 'Retry-After'?: string } };
      const retryAfterHeader = response?.headers?.['retry-after'] || response?.headers?.['Retry-After'];
      if (retryAfterHeader) {
        const retryAfter = parseInt(retryAfterHeader, 10);
        if (!isNaN(retryAfter) && retryAfter > 0) {
          return retryAfter;
        }
      }
    }
    // Verificar si el error tiene retryAfter directamente
    if ('retryAfter' in error && typeof (error as { retryAfter: unknown }).retryAfter === 'number') {
      return (error as { retryAfter: number }).retryAfter;
    }
  }
  return defaultSeconds;
};

export const checkAuthStatusUseCaseThunk = createAsyncThunk(
  'auth/checkAuthStatusUseCase',
  async (_, { rejectWithValue, getState }) => {
    try {
      // ✅ OPTIMIZADO: Deduplicación - si ya hay una petición pendiente, reutilizar resultado
      if (pendingCheck) {
        try {
          return await pendingCheck;
        } catch (error) {
          // Si la petición pendiente falla, continuar con nueva petición
          console.warn('Error en petición pendiente de autenticación, continuando con nueva petición:', error);
          pendingCheck = null;
        }
      }

      const state = getState() as { auth: AuthState };
      const { lastChecked, authState, rateLimitRetryAfter } = state.auth;
      const now = Date.now();
      
      // ✅ CRÍTICO: Si estamos en rate limit, esperar antes de reintentar
      if (rateLimitRetryAfter && now < rateLimitRetryAfter) {
        const waitTime = Math.ceil((rateLimitRetryAfter - now) / 1000);
        console.warn(`[Auth] Rate limit activo, esperando ${waitTime} segundos antes de reintentar`);
        return rejectWithValue({ 
          message: 'RATE_LIMITED', 
          status: 429,
          retryAfter: rateLimitRetryAfter 
        });
      }
      
      const CACHE_DURATION = 15 * 1000; // 15 segundos (balance entre performance y frescura)
      
      // Si ya se verificó recientemente y el estado está resuelto, no hacer otra llamada
      if (lastChecked && (now - lastChecked) < CACHE_DURATION) {
        if (authState === 'authenticated' || authState === 'unauthenticated') {
          // Retornar el usuario actual si está autenticado
          if (authState === 'authenticated' && state.auth.user) {
            return state.auth.user;
          }
          // Si no está autenticado, rechazar
          return rejectWithValue({ message: 'UNAUTHENTICATED' });
        }
      }
      
      // Crear nueva petición y guardarla para deduplicación
      pendingCheck = checkAuthStatusUseCase();
      
      try {
        const profile = await pendingCheck;
        pendingCheck = null; // Limpiar después de éxito
        return profile; // fulfilled
      } catch (error) {
        pendingCheck = null; // Limpiar después de error
        throw error;
      }
    } catch (e: unknown) {
      // ✅ CRÍTICO: Detectar errores 429 y manejarlos de forma especial
      if (isRateLimitError(e)) {
        const retryAfterSeconds = getRetryAfter(e, 60);
        const retryAfterTimestamp = Date.now() + (retryAfterSeconds * 1000);
        console.error(`[Auth] Rate limit detectado (429), reintentar después de ${retryAfterSeconds} segundos`);
        return rejectWithValue({ 
          message: 'RATE_LIMITED', 
          status: 429,
          retryAfter: retryAfterTimestamp 
        });
      }
      
      const errorMessage = e instanceof Error ? e.message : 'UNAUTHENTICATED';
      return rejectWithValue({ message: errorMessage });
    }
  }
);

const slice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setGuestMode: (state) => {
      state.user = null;
      state.authState = 'guest';
      state.error = null;
      state.lastChecked = Date.now();
      state.rateLimitRetryAfter = null;
    },
    logoutLocal: (state) => {
      state.user = null;
      state.authState = 'unauthenticated';
      state.error = null;
      state.lastChecked = Date.now();
      state.rateLimitRetryAfter = null;
    },
    /**
     * Invalida el cache de autenticación forzando una nueva verificación
     * Útil después de operaciones de autenticación para asegurar estado actualizado
     */
    invalidateAuthCache: (state) => {
      state.lastChecked = null;
    },
    /**
     * Actualiza el perfil del usuario en Redux sin hacer una nueva llamada HTTP
     * Útil después de actualizar el perfil para reflejar cambios en tiempo real
     */
    updateUser: (state, action: PayloadAction<UserProfile>) => {
      if (state.authState === 'authenticated') {
        state.user = action.payload;
      }
    },
  },
  extraReducers: (builder) => {
    builder
        .addCase(checkAuthStatusUseCaseThunk.pending, (state) => {
          // Solo cambiar a loading si no estamos en rate limit
          // Esto previene que rate_limited se sobrescriba durante reintentos
          if (state.authState !== 'rate_limited') {
            state.authState = 'loading';
          }
          state.error = null;
        })
        .addCase(checkAuthStatusUseCaseThunk.fulfilled, (state, action: PayloadAction<UserProfile>) => {
          state.user = action.payload;
          state.authState = 'authenticated';
          state.error = null;
          state.lastChecked = Date.now();
          state.rateLimitRetryAfter = null; // Limpiar rate limit al autenticar exitosamente
        })
      .addCase(checkAuthStatusUseCaseThunk.rejected, (state, action) => {
        const payload = action.payload as { message?: string; status?: number; retryAfter?: number } | undefined;
        const errorMessage = payload?.message ?? 'UNAUTHENTICATED';
        
        // ✅ CRÍTICO: Si es rate limit (429), mantener estado loading y NO redirigir
        if (payload?.status === 429 || errorMessage === 'RATE_LIMITED') {
          state.authState = 'rate_limited';
          state.error = errorMessage;
          state.rateLimitRetryAfter = payload?.retryAfter ?? (Date.now() + 60000); // Default 60 segundos
          // NO cambiar lastChecked para permitir reintento después del delay
          // NO limpiar user si existe (podría estar autenticado pero con rate limit)
          return;
        }
        
        // Para otros errores, comportamiento normal
        state.user = null;
        state.authState = 'unauthenticated';
        state.error = errorMessage;
        state.lastChecked = Date.now();
        state.rateLimitRetryAfter = null; // Limpiar rate limit si no aplica
      });
  },
});

export const { setGuestMode, logoutLocal, invalidateAuthCache, updateUser } = slice.actions;
export default slice.reducer;


