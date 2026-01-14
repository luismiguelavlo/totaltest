import { useCallback, useState, useTransition } from 'react';
import { useDispatch } from 'react-redux';
import { logoutLocal } from '@/store/slices/auth.slice';
import { clearSummary } from '@/store/cart/cartSlice';
import { detectAuthType } from '@/helpers/auth-detector';
import { logoutUseCase } from '@/core/use-cases/auth/logout.use-case';
import { totalBackendFetcher } from '@/config/total_backend.adapter';
import { clearValidityCache, clearTokenCache } from '@/utils/validityCache';
import { clearVehiclesCache, clearImmovablesCache, clearPaymentCalendarCache } from '@/utils/entitiesCache';
import { clearPaymentsCache } from '@/utils/paymentsCache';
import { clearUserProfileCache } from '@/utils/userProfileCache';
import { clearAllAlertsCache } from '@/utils/alertsCache';
import { tokenManager } from '@/utils/tokenManager';
import { persistor, type AppDispatch } from '@/store/store';
import { logErrorToExternalService } from '@/utils/error-logger';

/**
 * Limpia el estado local completo (Redux, cachés, tokens)
 */
const clearLocalState = (dispatch: AppDispatch) => {
  dispatch(logoutLocal());
  dispatch(clearSummary());
  clearValidityCache();
  clearTokenCache();
  clearVehiclesCache();
  clearImmovablesCache();
  clearPaymentCalendarCache();
  clearPaymentsCache();
  clearUserProfileCache();
  clearAllAlertsCache();
  tokenManager.clearToken();
};

/**
 * Limpia Redux Persist de forma segura
 */
const purgePersist = async (): Promise<void> => {
  try {
    await persistor.purge();
  } catch (purgeError: unknown) {
    const errorMessage = purgeError instanceof Error ? purgeError.message : 'Unknown error';
    console.warn('[useLogout] Error purging persist:', errorMessage);
  }
};

/**
 * Ejecuta el logout según el tipo de autenticación
 * 
 * Para providers (social): La API Route /auth/signout maneja:
 * - Cierre de sesión en Supabase
 * - Eliminación de cookie access_token
 * - Llamada al backend /auth/logout
 * - Retorna una redirección a /login-options
 * 
 * Para usuarios normales: Hace logout directo en el backend
 */
const performLogout = async (authType: 'social' | 'normal'): Promise<void> => {
  if (authType === 'social') {
    // Usar redirect: 'manual' para evitar que el navegador siga automáticamente
    // la redirección del servidor. Haremos la redirección manualmente después.
    const response = await fetch('/auth/signout', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      redirect: 'manual', // No seguir redirección automática, la haremos manualmente
    });

    // Verificar que la respuesta sea una redirección (307/308) o exitosa
    if (response.status !== 0 && !response.ok && response.status < 300) {
      throw new Error('Error al cerrar sesión');
    }
  } else {
    // Para usuarios normales: hacer logout en el backend
    await logoutUseCase(totalBackendFetcher);
  }
};

/**
 * Redirige al usuario a la página de login
 */
const redirectToLogin = (): void => {
  if (globalThis.window !== undefined) {
    globalThis.window.location.href = '/login-options';
  }
};

/**
 * Hook para manejar el logout del usuario
 *
 * Detecta el tipo de autenticación y usa el endpoint correcto:
 * - Social (Supabase): /auth/signout (API Route - cierra Supabase + backend + redirección automática)
 * - Normal (backend): logoutUseCase (directo desde cliente - cierra solo backend, requiere redirección manual)
 *
 * Flujo:
 * 1. Limpia el estado local (Redux, cachés, tokens)
 * 2. Ejecuta el logout según el tipo de autenticación
 * 3. Redirige a /login-options (solo para usuarios normales, providers ya redirigen desde el servidor)
 */
export const useLogout = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending] = useTransition();
  const dispatch = useDispatch();

  const logout = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // 1. Limpiar estado local primero (tokens, Redux, cachés)
      clearLocalState(dispatch);
      await purgePersist();

      // 2. Detectar tipo de autenticación y ejecutar logout
      const authType = await detectAuthType();
      await performLogout(authType);

      // 3. Redirigir manualmente (tanto para providers como usuarios normales)
      // Para providers, el servidor retorna una redirección pero usamos redirect: 'manual'
      // para evitar doble redirección, así que hacemos la redirección manualmente aquí
      redirectToLogin();
    } catch (e) {
      logErrorToExternalService(
        e,
        'useLogout',
        'logout',
        'Error al manejar el logout [flat 45]'
      );
      const errorMessage = e instanceof Error ? e.message : 'Error desconocido';
      setError(errorMessage);
      // En caso de error, asegurar que el estado esté limpio y redirigir
      clearLocalState(dispatch);
      await purgePersist();
      redirectToLogin();
      throw e;
    } finally {
      setLoading(false);
    }
  }, [dispatch]);

  return { loading: loading === true || isPending === true, error, logout };
};
