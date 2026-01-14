/**
 * Payment Callback Route Handler
 * Handles the redirect from the payment gateway (paymentsway.co)
 * Redirects to confirmation-payment if successful, error-payment if failed
 *
 * ✅ Incluye rate limiting y validación Zod
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { checkRateLimit, getClientIP, RATE_LIMIT_CONFIGS } from '@/lib/rate-limit';

/**
 * Schema de validación para los parámetros del callback
 */
const paymentCallbackSchema = z.object({
  status: z.string().optional(),
  transactionId: z.string().optional(),
  error: z.string().optional(),
  success: z.string().optional(),
  paymentId: z.string().optional(),
});

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const origin = requestUrl.origin;

  // Rate limiting - 30 requests por minuto
  const clientIP = getClientIP(request);
  const rateLimitResult = checkRateLimit(`payment-callback:${clientIP}`, RATE_LIMIT_CONFIGS.normal);

  if (!rateLimitResult.success) {
    return NextResponse.redirect(`${origin}/error-payment?reason=rate-limit`);
  }

  // Extraer y validar parámetros
  const rawParams = {
    status: requestUrl.searchParams.get('status') ?? undefined,
    transactionId: requestUrl.searchParams.get('transactionId') ?? undefined,
    error: requestUrl.searchParams.get('error') ?? undefined,
    success: requestUrl.searchParams.get('success') ?? undefined,
    paymentId: requestUrl.searchParams.get('paymentId') ?? undefined,
  };

  const parseResult = paymentCallbackSchema.safeParse(rawParams);

  if (!parseResult.success) {
    return NextResponse.redirect(`${origin}/error-payment?reason=invalid-params`);
  }

  const { status, transactionId, error, success, paymentId } = parseResult.data;

  // Determinar si la transacción fue exitosa
  // Consideramos exitosa si:
  // - status === 'success' o 'approved' o 'completed'
  // - success === 'true' o '1'
  // - No hay parámetro 'error'
  // - paymentId o transactionId están presentes (indica que se procesó)
  const isSuccess =
    status?.toLowerCase() === 'success' ||
    status?.toLowerCase() === 'approved' ||
    status?.toLowerCase() === 'completed' ||
    success?.toLowerCase() === 'true' ||
    success === '1' ||
    (!error && (paymentId || transactionId));

  // Si hay un error explícito, es fallida
  const isError =
    status?.toLowerCase() === 'error' ||
    status?.toLowerCase() === 'failed' ||
    status?.toLowerCase() === 'rejected' ||
    status?.toLowerCase() === 'cancelled' ||
    error !== undefined;

  // Redirigir según el resultado
  if (isError) {
    // Transacción fallida - redirigir a error-payment
    return NextResponse.redirect(`${origin}/error-payment`);
  } else if (isSuccess) {
    // Transacción exitosa - redirigir a confirmation-payment
    return NextResponse.redirect(`${origin}/confirmation-payment`);
  } else {
    // Si no podemos determinar el estado, asumimos error por seguridad
    return NextResponse.redirect(`${origin}/error-payment`);
  }
}

