/**
 * Generate Checkout Use Case
 *
 * This use case handles the business logic for generating payment checkouts.
 * It coordinates between the presentation layer and the infrastructure layer
 * to create payment sessions and return checkout URLs.
 *
 * @module UseCases
 * @author Luis Miguel Avendaño
 * @since 1.0.0
 */

import { CheckoutSCIResponse } from '@/infraestructure/interfaces/checkout-sci-response.interface';
import { PaymentDataSCI } from '../../../store';
import { AppError, AuthenticationError, RequestCancelledError, isAxiosHttpError } from '@/core/types/error.types';
import { HttpAdapter } from '@/config/http/http.adapter';
import axios, { AxiosRequestConfig } from 'axios';
import { logErrorToExternalService } from '@/utils/error-logger';

/**
 * Helper: Extrae el mensaje de error de la respuesta HTTP
 */
const extractErrorMessage = (error: unknown): string => {
  logErrorToExternalService(
    error,
    'extractErrorMessage',
    'extractErrorMessage',
    'Error al extraer el mensaje de error [flat 25]'
  )
  if (!isAxiosHttpError(error)) {
    return 'Error desconocido';
  }

  return error.response?.data?.message ?? error.response?.data?.status?.message ?? 'Error desconocido';
};

/**
 * Helper: Extrae el código de estado HTTP del error
 */
const extractStatusCode = (error: unknown): number => {
  if (!isAxiosHttpError(error)) {
    return 500;
  }

  return error.response?.status ?? 500;
};

/**
 * Helper: Registra detalles del error para debugging
 */
const logErrorDetails = (error: unknown): void => {
  console.error('🛒 [UseCase] ERROR en generateCheckoutUseCase:', error);
  console.error('🛒 [UseCase] Error details:', {
    isCancel: axios.isCancel(error),
    isAxiosError: isAxiosHttpError(error),
    status: isAxiosHttpError(error) ? error.response?.status : undefined,
    data: isAxiosHttpError(error) ? error.response?.data : undefined,
    message: error instanceof Error ? error.message : 'Unknown error',
  });
};

/**
 * Helper: Maneja errores específicos y lanza excepciones apropiadas
 */
const handleCheckoutError = (error: unknown): never => {
  if (axios.isCancel(error)) {
    throw new RequestCancelledError();
  }

  if (isAxiosHttpError(error) && error.response?.status === 401) {
    throw new AuthenticationError();
  }

  const errorMessage = extractErrorMessage(error);
  const statusCode = extractStatusCode(error);

  throw new AppError(errorMessage, statusCode);
};

/**
 * Generates a payment checkout session
 *
 * This function implements the business logic for creating payment checkout sessions.
 * It takes payment data and creates a checkout session through the payment API,
 * returning a URL that the user can use to complete their payment.
 *
 * @param fetcher - HTTP adapter for making API requests to the payment service
 * @param paymentDataSCI - Payment data containing all necessary information for checkout
 * @param token - Authentication token for API access
 * @returns Promise that resolves to the checkout URL for payment completion
 * @throws {AppError} When the checkout generation fails
 * @throws {AuthenticationError} When authentication fails (401)
 * @throws {RequestCancelledError} When the request is cancelled
 */
export const generateCheckoutUseCase = async (
  fetcher: HttpAdapter,
  paymentDataSCI: PaymentDataSCI,
  token: string
): Promise<string> => {
  try {
    const config: AxiosRequestConfig = {
      headers: { Authorization: `Bearer ${token}` },
    };

    const response = await fetcher.post<CheckoutSCIResponse>(
      '/TotalApp/CrearTransaccion',
      { ...paymentDataSCI },
      config
    );

    if (!response.url) {
      console.error('🛒 [UseCase] ERROR: La respuesta no contiene URL');
      throw new AppError('La respuesta del servidor no contiene una URL de checkout', 500);
    }

    return response.url;
  } catch (error: unknown) {
    logErrorDetails(error);
    handleCheckoutError(error);
    // Este return nunca se ejecutará porque handleCheckoutError siempre lanza
    // pero es necesario para satisfacer el tipo de retorno de TypeScript
    return '';
  }
};

// Re-export con nombre legacy para compatibilidad
export const generateCheckoutUseCases = generateCheckoutUseCase;
