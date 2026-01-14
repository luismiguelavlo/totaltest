/**
 * Helper para detectar el tipo de autenticación del usuario
 * 
 * Detecta si el usuario está autenticado con:
 * - Supabase (OAuth social) → usa getUserProfileUseCase y /auth/signout (API Route)
 * - Login normal (backend) → usa /auth/me y logoutUseCase (directo desde cliente)
 */

"use client";

import { createClient } from "@/lib/supabase/client";
import { logger } from "@/utils/logger";

/**
 * Tipo de autenticación detectado
 */
export type AuthType = "social" | "normal";

/**
 * Detecta si el usuario tiene una sesión activa de Supabase
 * @returns Promise que resuelve a true si hay sesión de Supabase, false en caso contrario
 */
const hasSupabaseSession = async (): Promise<boolean> => {
  // Solo ejecutar en el cliente
  if (typeof window === "undefined") {
    return false;
  }

  try {
    const supabase = createClient();
    const {
      data: { session },
      error,
    } = await supabase.auth.getSession();

    if (error) {
      return false;
    }

    return !!session?.access_token;
  } catch (error) {
    logger.error("Error al obtener sesión de Supabase", error, {
      component: "auth-detector",
      action: "hasSupabaseSession",
    });
    return false;
  }
};

/**
 * Detecta el tipo de autenticación del usuario
 * 
 * @returns Promise que resuelve al tipo de autenticación:
 * - "social": Usuario autenticado con Supabase (OAuth)
 * - "normal": Usuario autenticado con login tradicional (backend)
 * 
 * @remarks
 * Esta función solo funciona en el cliente. En el servidor siempre retorna "normal".
 */
export const detectAuthType = async (): Promise<AuthType> => {
  // Solo ejecutar en el cliente
  if (typeof window === "undefined") {
    return "normal";
  }

  const hasSupabase = await hasSupabaseSession();
  return hasSupabase ? "social" : "normal";
};

