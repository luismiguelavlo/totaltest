import { withSentryConfig } from "@sentry/nextjs";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Enable React strict mode for better error detection
  reactStrictMode: true,

  // Don't expose Next.js version in headers
  poweredByHeader: false,

  // Disable source maps in production for security
  productionBrowserSourceMaps: false,

  // Enable standalone output for Docker/OpenShift deployment
  // This creates a minimal .next/standalone directory with only necessary files
  // BASADO EN: total_btn_checkout_frontend/next.config.ts línea 29
  output: 'standalone',

  // Configurar el root del proyecto para evitar warnings de múltiples lockfiles
  outputFileTracingRoot: process.cwd(),


  // Transpilación de paquetes de Supabase para resolver problemas con chunks
  // Esto asegura que los módulos internos de Supabase se transpilen correctamente
  transpilePackages: [
    '@supabase/supabase-js',
    '@supabase/ssr',
    '@supabase/storage-js',
    '@supabase/realtime-js',
    '@supabase/functions-js',
    '@supabase/postgrest-js',
    '@supabase/gotrue-js',
  ],

  // Paquetes externos para Server Components (movido de experimental en Next.js 16)
  // Estos paquetes no se incluirán en el bundle del servidor
  serverExternalPackages: [],

  // Configuración de imágenes
  images: {
    // Deshabilitar optimización de imágenes si hay problemas de permisos en OpenShift
    // O usar un directorio temporal con permisos de escritura
    unoptimized: false,
    // Configurar el formato de imágenes permitido
    formats: ['image/avif', 'image/webp'],
    // Configurar dominios permitidos para imágenes remotas
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
      {
        protocol: 'http',
        hostname: '**',
      },
    ],
  },

  // Configuración de headers de seguridad mejorada
  async headers() {
    return [
      {
        source: "/(.*)", // Aplica a todas las rutas
        headers: [
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Content-Security-Policy",
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://us.i.posthog.com https://us-assets.i.posthog.com https://js.sentry-cdn.com",
              "worker-src 'self' blob:",
              "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
              "font-src 'self' https://fonts.gstatic.com",
              "img-src 'self' data: https:",
              "connect-src 'self' https://api.totalapp.com.co https://us.i.posthog.com https://us-assets.i.posthog.com http://localhost:3200 https://o4508693166555136.ingest.us.sentry.io https://*.supabase.co https://*.supabase.in http://apitotalapp.sycpruebas.com https://apitotalapp.sycpruebas.com https://pagossi.sycpruebas.com https://totalapp.sycpruebas.com http://totalapp.sycpruebas.com https://totalapp.sycpruebas.com",
              "frame-ancestors 'none'",
              "base-uri 'self'",
              "form-action 'self'",
              // ⚠️ CRÍTICO: NO usar "upgrade-insecure-requests" porque IUVA requiere HTTP explícito
              // "upgrade-insecure-requests", // COMENTADO: Permite HTTP para IUVA
            ].join("; "),
          },
          {
            key: "X-XSS-Protection",
            value: "1; mode=block",
          },
          {
            key: "X-DNS-Prefetch-Control",
            value: "off",
          },
          {
            key: "X-Download-Options",
            value: "noopen",
          },
          {
            key: "X-Permitted-Cross-Domain-Policies",
            value: "none",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=31536000; includeSubDomains; preload",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), payment=()",
          },
        ],
      },
    ];
  },

  // Aquí puedes agregar otras configuraciones si lo necesitas
};

export default withSentryConfig(nextConfig, {
  // Para todas las opciones disponibles, consulta:
  // https://www.npmjs.com/package/@sentry/webpack-plugin#options

  org: "fintrace",
  project: "totalapp",

  // Solo imprimir logs para subir sourcemaps en CI
  silent: !process.env.CI,

  // Subir más sourcemaps para stack traces más claros (puede aumentar tiempo de build)
  widenClientFileUpload: true,

  // Reescritura de ruta para evitar bloqueadores de anuncios
  tunnelRoute: "/monitoring",

  // Quitar logs de Sentry para reducir el tamaño del bundle
  disableLogger: true,

  // Habilitar monitoreo de crons en Vercel (no aplica en App Router aún)
  automaticVercelMonitors: true,
});
