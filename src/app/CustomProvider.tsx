"use client";
import { store, persistor } from "@/store/store";
import React, { useEffect, useRef, useState } from "react";
import { Provider } from "react-redux";
import { PersistGate } from "redux-persist/integration/react";
import { PostHogProvider as PHProvider } from "posthog-js/react";
import ErrorBoundary from "@/components/commons/Boundary/ErrorBoundary";
import { logger } from "@/utils/logger";
import { useAuthGuard, useEphemeralVehiclesCleanup } from "@/hooks";
import { DESKTOP_BREAKPOINT, DESKTOP_COOKIE_NAME } from "@/config/routes.config";
// Inicializar locale en español para PrimeReact
import "@/config/primeReactLocale";

// ✅ OPTIMIZADO: PostHog se inicializa solo después de la primera interacción del usuario
// Esto mejora el rendimiento inicial de la aplicación
import type { PostHog } from "posthog-js";

// Flag global para habilitar/deshabilitar PostHog
const IS_POSTHOG_ENABLED = false;

let posthogClient: PostHog | null = null;
let posthogInitialized = false;

const initPostHog = async () => {
  if (!IS_POSTHOG_ENABLED || posthogInitialized || typeof window === "undefined") {
    return posthogClient;
  }

  try {
    // Lazy load de PostHog solo cuando se necesita
    const posthog = (await import('posthog-js')).default;
    
    posthog.init("phc_8e0LX3r916ljt4x3jOBGRF40OxQCJf4RBf03gPNve7m", {
      api_host: "https://us.i.posthog.com",
      capture_pageview: false, // Disable automatic pageview capture, as we capture manually
      loaded: (posthog) => {
        posthogClient = posthog;
      },
    });
    
    posthogInitialized = true;
    posthogClient = posthog;
    
    return posthog;
  } catch (error) {
    // ✅ OPTIMIZADO: Usar logger en lugar de console.error
    logger.error('Error inicializando PostHog', error as Error, {
      component: 'CustomProvider',
      action: 'initPostHog',
    });
    return null;
  }
};

export default function CustomProvider({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [posthogReady, setPosthogReady] = useState(false);
  const initAttemptedRef = useRef(false);

  useEffect(() => {
    if (!IS_POSTHOG_ENABLED) {
      return;
    }

    // ✅ OPTIMIZADO: Inicializar PostHog solo después de la primera interacción del usuario
    // Esto mejora el First Contentful Paint (FCP) y Time to Interactive (TTI)
    const handleUserInteraction = async () => {
      if (initAttemptedRef.current) return;
      initAttemptedRef.current = true;

      const client = await initPostHog();
      if (client) {
        setPosthogReady(true);
      }
    };

    // Escuchar múltiples tipos de interacción para inicializar PostHog
    const events = ['mousedown', 'touchstart', 'scroll', 'keydown'];
    
    events.forEach(event => {
      window.addEventListener(event, handleUserInteraction, { once: true, passive: true });
    });

    // También inicializar después de un delay si no hay interacción (fallback)
    // Esto asegura que PostHog se inicialice eventualmente, pero no bloquea el render inicial
    const fallbackTimer = setTimeout(() => {
      if (!initAttemptedRef.current) {
        handleUserInteraction();
      }
    }, 3000); // 3 segundos como fallback

    return () => {
      events.forEach(event => {
        window.removeEventListener(event, handleUserInteraction);
      });
      clearTimeout(fallbackTimer);
    };
  }, []);

  return (
    <ErrorBoundary
      onError={(error, errorInfo) => {
        logger.error("Error capturado en ErrorBoundary", error, {
          component: "CustomProvider",
          action: "error-boundary",
          errorInfo,
        });
      }}
    >
      <Provider store={store}>
        <PersistGate loading={null} persistor={persistor}>
          {/* ✅ FIX: AuthInitializer fuera de las ramas condicionales para evitar re-mounts */}
          <AuthInitializer />
          <DesktopDetectorInitializer />
          {/* ✅ OPTIMIZADO: PostHogProvider solo se renderiza cuando PostHog está listo */}
          {posthogReady && posthogClient ? (
            <PHProvider client={posthogClient}>
              {children}
            </PHProvider>
          ) : (
            children
          )}
        </PersistGate>
      </Provider>
    </ErrorBoundary>
  );
}

/**
 * Componente que inicializa la autenticación
 * 
 * ✅ OPTIMIZADO: Usa hooks especializados para separar responsabilidades
 * - useAuthGuard: Maneja toda la lógica de autenticación, OAuth sync, y redirecciones
 * 
 * Este componente no renderiza nada, solo ejecuta efectos para inicializar la autenticación.
 * 
 * @component
 */
/**
 * Comparación personalizada para React.memo
 * Previene re-renders innecesarios cuando las props no cambian
 */
const arePropsEqual = () => {
  // Este componente no tiene props, siempre retornar true
  return true;
};

const AuthInitializer = React.memo(() => {
  // ✅ OPTIMIZADO: Usar hook especializado que combina toda la lógica de autenticación
  // useAuthGuard tiene protección interna para evitar ejecuciones duplicadas
  // Es normal que este componente se re-monte múltiples veces durante la rehidratación de PersistGate
  useAuthGuard();
  
  // ✨ Limpiar datos de vehículos efímeros cuando el usuario inicia sesión
  useEphemeralVehiclesCleanup();

  return null;
}, arePropsEqual);

// Agregar displayName para mejor debugging en React DevTools
AuthInitializer.displayName = 'AuthInitializer';

/**
 * Componente que inicializa la detección de desktop
 * 
 * Setea la cookie device-is-desktop en la primera carga para que el middleware
 * pueda leerla en requests subsecuentes. Esto mejora la precisión de la detección
 * ya que el cliente tiene acceso a window.innerWidth.
 * 
 * @component
 */
const DesktopDetectorInitializer = React.memo(() => {
  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Detectar desktop inicialmente
    const isDesktop = window.innerWidth >= DESKTOP_BREAKPOINT;
    
    // Setear cookie para que el middleware la lea
    // Esta cookie será actualizada por useDesktopDetection cuando cambie el tamaño
    const cookieValue = isDesktop.toString();
    const maxAge = 24 * 60 * 60; // 24 horas en segundos
    
    document.cookie = `${DESKTOP_COOKIE_NAME}=${cookieValue}; path=/; max-age=${maxAge}; SameSite=Lax`;
  }, []);

  return null;
});

// Agregar displayName para mejor debugging en React DevTools
DesktopDetectorInitializer.displayName = 'DesktopDetectorInitializer';
