// This file configures the initialization of Sentry on the client.
// The added config here will be used whenever a users loads a page in their browser.
// https://docs.sentry.io/platforms/javascript/guides/nextjs/

import * as Sentry from '@sentry/nextjs';

// ✅ FIX: Handler global para errores de Replay (Permission denied, etc.)
// Estos errores son comunes cuando Replay intenta acceder a elementos en iframes o shadow DOM
if (typeof window !== 'undefined') {
  // Handler para errores síncronos
  const originalError = window.onerror;
  window.onerror = function (message, source, lineno, colno, error) {
    // Silenciar errores de Sentry Replay relacionados con acceso al DOM
    if (
      typeof message === 'string' &&
      (message.includes('Permission denied') ||
        message.includes('childNodes') ||
        message.includes('cross-origin') ||
        (source && source.includes('sentry-internal_replay')))
    ) {
      // Silenciar estos errores específicos de Replay
      return true; // Indica que el error fue manejado
    }

    // Para otros errores, usar el handler original si existe
    if (originalError) {
      return originalError.call(window, message, source, lineno, colno, error);
    }

    return false;
  };

  // Handler para promesas rechazadas no manejadas
  const originalUnhandledRejection = window.onunhandledrejection;
  window.onunhandledrejection = function (event) {
    // Silenciar errores de Sentry Replay en promesas rechazadas
    if (
      event.reason &&
      typeof event.reason === 'object' &&
      'message' in event.reason &&
      typeof event.reason.message === 'string' &&
      (event.reason.message.includes('Permission denied') ||
        event.reason.message.includes('childNodes') ||
        event.reason.message.includes('cross-origin'))
    ) {
      event.preventDefault(); // Prevenir que se muestre en la consola
      return;
    }

    // Para otros errores, usar el handler original si existe
    if (originalUnhandledRejection) {
      return originalUnhandledRejection.call(window, event);
    }
  };

  // ✅ FIX: Wrapper para MutationObserver para capturar errores de acceso al DOM
  // Esto ayuda a prevenir errores cuando Sentry Replay intenta acceder a elementos restringidos
  const OriginalMutationObserver = window.MutationObserver;
  if (OriginalMutationObserver) {
    window.MutationObserver = class SafeMutationObserver extends OriginalMutationObserver {
      constructor(callback: MutationCallback) {
        // Envolver el callback para capturar errores de acceso al DOM
        const safeCallback: MutationCallback = (mutations, observer) => {
          try {
            callback(mutations, observer);
          } catch (error) {
            // Silenciar errores de acceso al DOM (Permission denied, childNodes, etc.)
            if (
              error instanceof Error &&
              (error.message.includes('Permission denied') ||
                error.message.includes('childNodes') ||
                error.message.includes('cross-origin'))
            ) {
              // Silenciar estos errores específicos
              return;
            }
            // Re-lanzar otros errores
            throw error;
          }
        };
        super(safeCallback);
      }
    } as typeof MutationObserver;
  }
}

// Función para inicializar Sentry de forma lazy en el cliente
// Las variables se inyectan en RUNTIME desde OpenShift ConfigMap
function initSentry() {
  // Leer DSN en runtime desde process.env (Next.js lo inyecta en el cliente)
  const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

  if (!dsn || dsn.trim() === '' || dsn.startsWith('$')) {
    return;
  }

  // ✅ FIX: Envolver inicialización en try-catch para manejar errores de Replay
  try {

    const integrations = [Sentry.browserTracingIntegration()];

    // ✅ FIX: Agregar Replay con configuraciones seguras para evitar errores de acceso al DOM
    // Configurar Replay para ignorar elementos problemáticos (iframes, shadow DOM, etc.)
    integrations.push(
      Sentry.replayIntegration({
        // ✅ FIX: Configurar Replay para ignorar elementos problemáticos
        // Ignorar elementos en iframes, shadow DOM, y elementos de terceros
        block: [
          // Ignorar todos los iframes (pueden causar errores de cross-origin)
          'iframe',
          // Ignorar shadow DOM
          '*[data-shadow-root]',
          // Ignorar elementos de PostHog si existen
          '[data-ph-capture]',
          '[data-ph-id]',
          // Ignorar scripts de terceros
          'script[src*="posthog"]',
          'script[src*="google"]',
          'script[src*="facebook"]',
          // Ignorar elementos por clase (usando selector de clase)
          '.ph-capture',
          '.ph-id',
          '.sentry-block',
        ],
        // Reducir acceso al DOM para evitar errores de permisos
        maskAllText: false,
        maskAllInputs: true, // Enmascarar inputs por seguridad
      })
    );

    Sentry.init({
      dsn,

      // Integrations for performance monitoring and session replay
      integrations,

      // ✅ FIX: El tunnelRoute se configura automáticamente desde next.config.ts
      // No es necesario configurarlo aquí, Sentry lo detecta automáticamente
      // Si ves peticiones a rutas locales, verifica que el DSN esté configurado correctamente

      // ✅ OPTIMIZADO: Reducido a 0.1 (10%) para reducir consumo de CPU y memoria en producción
      // Captura suficiente información para monitoreo sin sobrecargar el sistema
      tracesSampleRate: 0.1,

      // Define trace propagation targets for distributed tracing
      // This allows Sentry to trace requests to these domains
      tracePropagationTargets: [
        'localhost',
        /^https:\/\/api\.totalapp\.com\.co/,
        /^https?:\/\/apitotalapp\.sycpruebas\.com/,
        /^https?:\/\/totalapp\.sycpruebas\.com/,
        /^https?:\/\/pagossi\.sycpruebas\.com/,
        /^https:\/\/.*\.supabase\.co/,
        /^https:\/\/.*\.supabase\.in/,
      ],

      // Define how likely Replay events are sampled.
      // This sets the sample rate to be 10%. You may want this to be 100% while
      // in development and sample at a lower rate in production
      replaysSessionSampleRate: 0.1,
      // Define how likely Replay events are sampled when an error occurs.
      replaysOnErrorSampleRate: 1.0,

      // Setting this option to true will print useful information to the console while you're setting up Sentry.
      debug: false,
    });
  } catch (error) {
    // ✅ FIX: Manejar errores de inicialización de Sentry (especialmente Replay)
    // Si hay un error al inicializar Sentry, no romper la aplicación
    if (error instanceof Error) {
      // Silenciar errores específicos de Replay relacionados con acceso al DOM
      if (
        error.message?.includes('Permission denied') ||
        error.message?.includes('childNodes') ||
        error.message?.includes('cross-origin')
      ) {
        // Solo loguear en desarrollo para debugging
        if (process.env.NODE_ENV === 'development') {
          console.warn('[Sentry] Error al inicializar Replay (ignorado):', error.message);
        }
        return; // Continuar sin Replay
      }
    }
    // Para otros errores, loguear pero no romper la aplicación
    console.error('[Sentry] Error al inicializar Sentry:', error);
  }
}

// Inicializar Sentry cuando el módulo se carga (en el cliente, Next.js lo inyecta en el cliente)
// Si estamos en el navegador, inicializar inmediatamente
if (typeof window !== 'undefined') {
  // Inicializar después de que el DOM esté listo
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initSentry);
  } else {
    // DOM ya está listo, inicializar inmediatamente
    initSentry();
  }
} else {
  // En el servidor durante SSR, también intentar inicializar
  // (aunque normalmente se inicializa desde sentry.server.config.ts)
  initSentry();
}

// Exportar hook para instrumentar navegaciones en Next.js
// Esto permite a Sentry rastrear transiciones de ruta
export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
