/**
 * Custom Hook for Payment Checkout Generation
 *
 * This hook provides functionality for generating payment checkout sessions
 * for vehicle tax payments. It handles the checkout creation process,
 * loading states, and integration with the payment service.
 *
 * @module Hooks
 * @author Luis Miguel Avendaño
 * @since 1.0.0
 */

import { useTransition, useCallback } from "react";
import { PaymentDataSCI } from "../store";
import { generateCheckoutAction } from "@/actions/cart/generate-checkout.action";

/**
 * Hook for generating payment checkout sessions
 *
 * Ahora usa Server Action para generar checkout de forma segura en el servidor.
 * 
 * @returns Object containing isLoading state and generateCheckout function
 * 
 * @example
 * ```typescript
 * const { generateCheckout, isLoading } = useCheckout();
 * const { getToken } = useGetToken();
 *
 * const token = await getToken();
 * const checkoutUrl = await generateCheckout(paymentData, token);
 * window.location.href = checkoutUrl;
 * ```
 */
export const useCheckout = () => {
  const [isPending, startTransition] = useTransition();

  /**
   * Generates a payment checkout session
   *
   * @param paymentDataSCI - Complete payment information for checkout generation
   * @param token - Authentication token from `getTokenAction` (Server Action)
   * @returns Promise that resolves to the checkout URL for payment completion
   * @throws {Error} When checkout generation fails
   */
  const generateCheckout = useCallback(
    async (paymentDataSCI: PaymentDataSCI, token: string): Promise<string> => {
      return new Promise<string>((resolve, reject) => {
        startTransition(async () => {
          try {
            const result = await generateCheckoutAction(paymentDataSCI, token);

            if (!result.success || !result.data) {
              const errorMessage =
                result.error ?? "Error al generar checkout";
              reject(new Error(errorMessage));
              return;
            }

            resolve(result.data);
          } catch (err: unknown) {
            const errorMessage = err instanceof Error ? err.message : "Error al generar checkout";
            reject(new Error(errorMessage));
          }
        });
      });
    },
    [startTransition]
  );

  return {
    isLoading: isPending,
    generateCheckout,
  };
};

