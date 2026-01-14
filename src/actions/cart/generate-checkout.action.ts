'use server';

import { generateCheckoutUseCases } from '@/core/use-cases/checkout/generate-checkout.use-case';
import { totalSciApiFetcher } from '@/config/total-sci-api.adapter';
import { PaymentDataSCI } from '@/store/validities/validitySlice';
import { getErrorStatus, getErrorMessage, isAxiosHttpError } from '@/core/types/error.types';

/**
 * Resultado de la Server Action para generar checkout
 */
export interface GenerateCheckoutActionResult {
  success: boolean;
  data?: string;
  error?: string;
  statusCode?: number;
}

/**
 * Server Action para generar una sesión de checkout de pago
 *
 * Crea una sesión de pago en la API de SCI y retorna la URL de checkout
 * para que el usuario complete el pago.
 *
 * Ventajas de usar Server Action:
 * - Se ejecuta en el servidor (más seguro)
 * - No expone detalles de error al cliente
 * - Mejor manejo de errores del backend
 *
 * @param paymentDataSCI - Datos completos del pago
 * @param token - Token de autenticación de la API de SCI
 * @returns Resultado de la operación con la URL de checkout si es exitoso
 *
 * @example
 * ```typescript
 * // En un Client Component:
 * "use client";
 *
 * import { generateCheckoutAction } from "@/actions/cart/generate-checkout.action";
 * import { getTokenAction } from "@/actions/cart/get-token.action";
 *
 * // Obtener token primero
 * const tokenResult = await getTokenAction();
 * if (!tokenResult.success || !tokenResult.data) {
 *   throw new Error("Error al obtener token");
 * }
 *
 * // Generar checkout
 * const checkoutResult = await generateCheckoutAction(paymentData, tokenResult.data);
 *
 * if (checkoutResult.success && checkoutResult.data) {
 *   // Redirigir a URL de checkout
 *   window.location.href = checkoutResult.data;
 * }
 * ```
 */
export async function generateCheckoutAction(
  paymentDataSCI: PaymentDataSCI,
  token: string
): Promise<GenerateCheckoutActionResult> {
  try {
    // Validar token
    if (!token?.trim()) {
      console.error('🛒 [ServerAction] ERROR: Token vacío o inválido');
      return {
        success: false,
        error: 'Token de autenticación requerido',
        statusCode: 401,
      };
    }

    // Validar paymentDataSCI
    if (!paymentDataSCI) {
      console.error('🛒 [ServerAction] ERROR: PaymentDataSCI es null/undefined');
      return {
        success: false,
        error: 'Los datos de pago son requeridos',
        statusCode: 400,
      };
    }

    // Validar campos requeridos
    if (!paymentDataSCI.idParametro || !paymentDataSCI.idCliente) {
      console.error('🛒 [ServerAction] ERROR: Campos requeridos faltantes', {
        idParametro: paymentDataSCI.idParametro,
        idCliente: paymentDataSCI.idCliente
      });
      return {
        success: false,
        error: 'Los datos de pago están incompletos',
        statusCode: 400,
      };
    }

    // Ejecutar use case (reutiliza lógica existente)
    const checkoutUrl = await generateCheckoutUseCases(totalSciApiFetcher, paymentDataSCI, token);
    return {
      success: true,
      data: checkoutUrl,
    };
  } catch (error: unknown) {
    console.error('🛒 [ServerAction] ERROR en generateCheckoutAction:', error);
    console.error('🛒 [ServerAction] Error details:', {
      message: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined,
      isAxiosError: isAxiosHttpError(error),
      response: isAxiosHttpError(error) ? {
        status: error.response?.status,
        data: error.response?.data
      } : undefined
    });
    
    // Preservar estructura de errores del backend para UI
    const statusCode = getErrorStatus(error);
    const backendMessage = isAxiosHttpError(error)
      ? error.response?.data?.message ?? error.response?.data?.status?.message
      : undefined;

    // Extraer mensaje de error
    let errorMessage = 'Error al generar checkout';

    if (backendMessage) {
      errorMessage = backendMessage;
    } else {
      errorMessage = getErrorMessage(error, errorMessage);
    }

    return {
      success: false,
      error: errorMessage,
      statusCode,
    };
  }
}
