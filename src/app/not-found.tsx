'use client'

// Forzar esta página a renderizarse de forma dinámica para evitar problemas
// de export estática en entornos como Docker/CI.
export const dynamic = 'force-dynamic';

import React, { useEffect } from 'react'
import { useRouter } from "next/navigation";
import { useAuth } from '@/hooks/useAuth';
import { useDesktopDetection } from '@/hooks/useDesktopDetection';

export default function NotFound() {
  const router = useRouter();
  const { authState, isAuthenticated, isGuestMode } = useAuth();
  const { isDesktop } = useDesktopDetection();

  useEffect(() => {
    // Esperar a que el estado de autenticación se resuelva
    if (authState === 'loading') {
      return;
    }

    // Si está en modo invitado, redirigir a /?mode=guest
    if (isGuestMode) {
      router.replace('/?mode=guest');
      return;
    }

    // Determinar ruta de redirección según dispositivo y autenticación
    let redirectPath: string;

    if (isDesktop) {
      // En desktop, siempre redirigir a / (OutOfScreen)
      redirectPath = '/';
    } else if (isAuthenticated) {
      // En móvil autenticado, redirigir a /general
      redirectPath = '/general';
    } else {
      // En móvil no autenticado, redirigir a /login-options
      redirectPath = '/login-options';
    }

    // Usar replace en lugar de push para no agregar al historial
    router.replace(redirectPath);
  }, [router, authState, isAuthenticated, isGuestMode, isDesktop]);

  // Retornar null mientras se redirige
  return null;
}
