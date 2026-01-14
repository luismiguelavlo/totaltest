// This file configures the initialization of Sentry for edge features (middleware, edge routes, and so on).
// The config you add here will be used whenever one of the edge features is loaded.
// Note that this config is unrelated to the Vercel Edge Runtime and is also required when running locally.
// https://docs.sentry.io/platforms/javascript/guides/nextjs/

import * as Sentry from '@sentry/nextjs';

// Inicialización condicional: solo inicializar Sentry si hay DSN válido
// Las variables se inyectan en RUNTIME desde OpenShift ConfigMap
const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

if (dsn && dsn.trim() !== '' && !dsn.startsWith('$')) {
  Sentry.init({
    dsn,

    // ✅ OPTIMIZADO: Reducido a 0.1 (10%) para reducir consumo de CPU y memoria en producción
    // Captura suficiente información para monitoreo sin sobrecargar el sistema
    tracesSampleRate: 0.1,

    // Setting this option to true will print useful information to the console while you're setting up Sentry.
    debug: false,
  });
} else {
  // En build-time, las variables pueden no estar disponibles
  // Sentry simplemente no se inicializa (no es crítico para el funcionamiento)
}
