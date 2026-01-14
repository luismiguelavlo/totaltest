/**
 * Custom Hook for Internal User Authentication
 *
 * This hook provides functionality for authenticating users in the internal system.
 * It handles login validation, authentication requests, and user session management.
 * This is different from useGetToken which handles SCI system authentication.
 *
 * @module Hooks
 * @author Senior Frontend Developer
 * @since 1.0.0
 */

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useDispatch, useSelector } from 'react-redux';
import { LoginCredentials, User } from '../core/entities/user.entity';
import { validateLoginForm, loginUser } from '../core/use-cases/auth/internal-auth.use-case';
import { AxiosAdapter } from '@/config/http/axios.adapter';
import { AppDispatch, RootState } from '@/store/store';
import { setGuestMode, checkAuthStatusUseCaseThunk } from '@/store/slices/auth.slice';
import { logErrorToExternalService } from '@/utils/error-logger';

/**
 * Hook for internal user authentication
 *
 * This hook encapsulates the logic for authenticating users in the internal system.
 * It provides form validation, loading state management, error handling, and
 * integration with the core authentication use case.
 *
 * The hook follows React best practices by:
 * - Managing loading states for better UX
 * - Providing comprehensive error handling
 * - Using core business logic for authentication
 * - Maintaining separation of concerns
 * - Using proper dependency injection
 *
 * **Important:** This hook is for INTERNAL system authentication only.
 * For SCI system authentication, use useGetToken instead.
 *
 * @returns Object containing authentication functions, loading state, and error management
 */
export const useAuth = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const router = useRouter();
  const dispatch = useDispatch<AppDispatch>();

  // Redux state
  const authState = useSelector((state: RootState) => state.auth.authState);
  const user = useSelector((state: RootState) => state.auth.user);

  // Computed values
  const isAuthenticated = authState === 'authenticated';
  const isGuestMode = authState === 'guest';

  // Removido: useEffect que causaba múltiples llamadas
  // La verificación de auth se hace solo una vez en AuthInitializer usando useAuthGuard

  /**
   * Authenticates user with internal system
   *
   * This function handles the complete authentication flow including
   * form validation, API communication, token storage, and redirection.
   * It coordinates with the core business logic to authenticate users
   * and manage their session.
   *
   * @param credentials - User login credentials (email and password) or User object for direct login
   * @returns Promise that resolves to authentication result with success status and data/errors
   * @throws {Error} When authentication fails due to network issues or system errors
   */
  const login = useCallback(async (credentials: LoginCredentials | User | { id: string; email: string; name?: string }) => {
    // Clear previous errors
    setErrors({});

    // If credentials is a User object (direct login), skip validation
    if ('id' in credentials && 'email' in credentials && !('password' in credentials)) {
      // Direct user login - refresh auth status
      setIsLoading(true);
      try {
        await dispatch(checkAuthStatusUseCaseThunk()).unwrap();
        router.push('/general');
        return { success: true };
      } catch (error) {
        logErrorToExternalService(
          error,
          'useAuth',
          'handleSetGuestMode',
          'Error al manejar el modo invitado [flat 44]'
        );
        const errorMessage = error instanceof Error ? error.message : 'Error desconocido';
        setErrors({ general: errorMessage });
        return { success: false, errors: { general: errorMessage } };
      } finally {
        setIsLoading(false);
      }
    }

    // Validate form credentials
    const validation = validateLoginForm(credentials as LoginCredentials);
    if (!validation.isValid) {
      setErrors(validation.errors);
      return { success: false, errors: validation.errors };
    }

    setIsLoading(true);
    try {
      // Create AxiosAdapter instance for internal authentication
      // Use environment variable or fallback to relative path for better flexibility
      const baseURL = process.env.NEXT_PUBLIC_INTERNAL_API_URL ??
        process.env.NEXT_PUBLIC_API_URL ??
        '/api/internal';

      const httpAdapter = new AxiosAdapter({ baseURL });

      const authResponse = await loginUser(httpAdapter, credentials as LoginCredentials);

      // Store authentication token securely
      localStorage.setItem('authToken', authResponse.token);

      // Refresh auth status in Redux
      await dispatch(checkAuthStatusUseCaseThunk()).unwrap();

      // Redirect user to dashboard after successful authentication
      router.push('/general');

      return { success: true, data: authResponse };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Error desconocido';
      setErrors({ general: errorMessage });
      return { success: false, errors: { general: errorMessage } };
    } finally {
      setIsLoading(false);
    }
  }, [router, dispatch]);

  /**
   * Clears all error states
   *
   * This function resets the errors object, clearing all validation
   * and authentication error messages. It's useful for clearing
   * errors when users start typing or when starting a new operation.
   */
  const clearErrors = useCallback(() => {
    setErrors({});
  }, []);

  /**
   * Sets the application to guest mode
   *
   * This function dispatches the setGuestMode action to Redux,
   * which sets the auth state to 'guest' and clears user data.
   */
  const handleSetGuestMode = useCallback(() => {
    dispatch(setGuestMode());
  }, [dispatch]);

  return {
    login,
    clearErrors,
    isLoading,
    errors,
    // Redux state
    authState,
    user,
    isAuthenticated,
    isGuestMode,
    setGuestMode: handleSetGuestMode,
  };
};
