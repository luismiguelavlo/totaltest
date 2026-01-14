/**
 * Tipos TypeScript para el módulo de registro
 * 
 * Este archivo contiene todos los tipos específicos utilizados en el proceso
 * de registro, mejorando la type safety y eliminando el uso de 'any'.
 * 
 * @module RegistrationTypes
 * @since 1.0.0
 */

import type { User } from '@supabase/supabase-js';

/**
 * Usuario de Supabase con campos relevantes para el registro OAuth
 * 
 * Representa la estructura del usuario que viene de Supabase después
 * de la autenticación OAuth, incluyendo metadata que puede contener
 * información del proveedor (Google, Facebook, Apple).
 * 
 * Usa el tipo User de Supabase directamente para compatibilidad con
 * funciones como detectOAuthProvider.
 */
export type SupabaseUser = User;

/**
 * Estado de registro OAuth pendiente (para Apple Private Relay)
 * 
 * Se usa cuando el usuario se autentica con Apple y tiene un email
 * de Private Relay. Guardamos los datos temporalmente para continuar
 * el registro después de que el usuario proporcione su email real.
 */
export interface PendingOAuthRegistration {
  user: SupabaseUser;
  authUserId: string;
  originalEmail: string;
}

/**
 * Error del servidor mapeado a un campo específico del formulario
 * 
 * Permite mostrar errores del backend directamente en el campo
 * correspondiente y navegar automáticamente al paso correcto.
 */
export interface ServerError {
  field: string;
  message: string;
  step: number;
}

/**
 * Estado de validación de pasos del registro
 * 
 * Indica qué pasos del formulario están válidos según el
 * ValidationContext.
 */
export interface ValidationState {
  personalInfo: boolean;
  location: boolean;
  credentials: boolean;
  codeVerification: boolean;
}

/**
 * Configuración de un paso del registro
 * 
 * Define la estructura de cada paso en el proceso de registro,
 * incluyendo su ID, etiqueta y key de validación.
 */
export interface StepConfig {
  id: number;
  label: string;
  key: keyof ValidationState;
}

/**
 * Modo de registro
 * 
 * - 'normal': Registro con email y código de verificación (3 pasos)
 * - 'social': Registro con OAuth (2 pasos, sin código)
 */
export type RegistrationMode = 'normal' | 'social';

/**
 * Provider OAuth soportado
 */
export type OAuthProvider = 'google' | 'facebook' | 'apple';

/**
 * Props del componente RegistrationWrapper
 */
export interface RegistrationWrapperProps {
  children: React.ReactNode;
  activeIndex: number;
  setActiveIndex: (index: number) => void;
  handleButtonClick: () => void;
  mode?: RegistrationMode;
  provider?: string;
  totalSteps?: number;
}

