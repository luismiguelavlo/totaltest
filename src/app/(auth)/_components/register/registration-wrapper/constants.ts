/**
 * Constantes específicas del componente RegistrationWrapper
 *
 * Este archivo contiene constantes que son específicas del componente
 * de registro y no son reutilizables en otros módulos.
 *
 * @module RegistrationWrapperConstants
 * @since 1.0.0
 */

import type { StepConfig, ValidationState } from '@/types/registration.types';

/**
 * Longitud del código de verificación
 *
 * Número de dígitos que debe tener el código OTP enviado
 * por email.
 */
export const VERIFICATION_CODE_LENGTH = 6;

/**
 * Dominio de Apple Private Relay
 *
 * Dominio utilizado por Apple para emails de Private Relay.
 * Se usa para detectar cuando un usuario necesita proporcionar
 * su email real.
 */
export const APPLE_PRIVATE_RELAY_DOMAIN = '@privaterelay.appleid.com';

/**
 * Configuración de pasos por modo de registro
 *
 * Define los pasos disponibles para cada modo de registro,
 * incluyendo su ID, etiqueta y key de validación.
 */
export const STEPS_CONFIG: Record<'normal' | 'social', readonly StepConfig[]> = {
  normal: [
    { id: 0, label: 'Información Personal', key: 'personalInfo' },
    { id: 1, label: 'Ubicación', key: 'location' },
    { id: 2, label: 'Verificación', key: 'codeVerification' },
  ],
  social: [
    { id: 0, label: 'Información Personal', key: 'personalInfo' },
    { id: 1, label: 'Ubicación', key: 'location' },
  ],
} as const;

/**
 * Mapeo de índices de paso a keys de validación
 *
 * Permite obtener el key de validación correspondiente
 * a partir del índice del paso actual.
 */
export const STEP_INDEX_TO_KEY: Record<number, keyof ValidationState> = {
  0: 'personalInfo',
  1: 'location',
  2: 'codeVerification',
} as const;

/**
 * Providers OAuth válidos
 *
 * Lista de proveedores OAuth soportados por la aplicación.
 */
export const VALID_OAUTH_PROVIDERS: readonly ('google' | 'facebook' | 'apple')[] = [
  'google',
  'facebook',
  'apple',
] as const;
