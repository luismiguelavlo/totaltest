# ============================================
# Multi-stage Dockerfile para Next.js en OpenShift
# Optimizado para seguridad y tamaño
# BASADO EN: total_btn_checkout_frontend/Dockerfile
# ============================================

# Stage 1: Dependencies - Instalar solo dependencias de producción
FROM node:20-alpine AS deps
# Usuario no-root para seguridad (OpenShift compatible)
RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nextjs

WORKDIR /app

# Copiar archivos de dependencias
# SEGURIDAD: Lista explícita de archivos para evitar usar glob patterns
# Esto mitiga el security hotspot docker:S6470 (recursively copying context directories)
COPY package.json ./
COPY package-lock.json ./

# Instalar dependencias de producción y desarrollo (necesarias para build)
# MANTENER --legacy-peer-deps como solicitado
RUN npm ci --legacy-peer-deps --ignore-scripts

# Stage 2: Builder - Construir la aplicación
FROM node:20-alpine AS builder
WORKDIR /app

# Copiar node_modules del stage anterior
COPY --from=deps /app/node_modules ./node_modules

# Copiar package.json y package-lock.json (necesarios para npm run build)
# SEGURIDAD: Lista explícita de archivos para evitar usar glob patterns
COPY package.json ./
COPY package-lock.json ./

# Copiar código fuente y archivos de configuración necesarios para el build
# SEGURIDAD: Lista explícita de archivos/directorios para evitar copiar datos sensibles
# Esto mitiga el security hotspot docker:S6470 (recursively copying context directories)
COPY src ./src
COPY public ./public
COPY next.config.ts ./
COPY tsconfig.json ./
COPY middleware.ts ./
COPY sentry.edge.config.ts ./
COPY sentry.server.config.ts ./

# Variables de entorno para build (NEXT_PUBLIC_* deben estar en build time)
# Estas se pasan como ARG y luego se convierten en ENV para el build
# IMPORTANTE: Usar sintaxis $VAR (sin paréntesis) para que Docker resuelva correctamente
ARG NEXT_PUBLIC_POSTHOG_HOST
ENV NEXT_PUBLIC_POSTHOG_HOST=$NEXT_PUBLIC_POSTHOG_HOST

ARG NEXT_PUBLIC_POSTHOG_KEY
ENV NEXT_PUBLIC_POSTHOG_KEY=$NEXT_PUBLIC_POSTHOG_KEY

ARG NEXT_PUBLIC_SENTRY_DSN
ENV NEXT_PUBLIC_SENTRY_DSN=$NEXT_PUBLIC_SENTRY_DSN

ARG NEXT_PUBLIC_TOTAL_BACKEND_URL
ENV NEXT_PUBLIC_TOTAL_BACKEND_URL=$NEXT_PUBLIC_TOTAL_BACKEND_URL

ARG NEXT_PUBLIC_TOTAL_SCI_API_URL
ENV NEXT_PUBLIC_TOTAL_SCI_API_URL=$NEXT_PUBLIC_TOTAL_SCI_API_URL

ARG NEXT_PUBLIC_LOGIN_PASSWORD
ENV NEXT_PUBLIC_LOGIN_PASSWORD=$NEXT_PUBLIC_LOGIN_PASSWORD

ARG NEXT_PUBLIC_SUPABASE_URL
ENV NEXT_PUBLIC_SUPABASE_URL=$NEXT_PUBLIC_SUPABASE_URL

ARG NEXT_PUBLIC_SUPABASE_ANON_KEY
ENV NEXT_PUBLIC_SUPABASE_ANON_KEY=$NEXT_PUBLIC_SUPABASE_ANON_KEY

ARG NEXT_PUBLIC_TOTAL_IA_URL
ENV NEXT_PUBLIC_TOTAL_IA_URL=$NEXT_PUBLIC_TOTAL_IA_URL

ARG NEXT_PUBLIC_TOTAL_IUVA_URL
ENV NEXT_PUBLIC_TOTAL_IUVA_URL=$NEXT_PUBLIC_TOTAL_IUVA_URL

ARG NEXT_PUBLIC_TOTAL_TRANSITO_API_URL
ENV NEXT_PUBLIC_TOTAL_TRANSITO_API_URL=$NEXT_PUBLIC_TOTAL_TRANSITO_API_URL

ARG NEXT_PUBLIC_TOTAL_URL
ENV NEXT_PUBLIC_TOTAL_URL=$NEXT_PUBLIC_TOTAL_URL

# Variables opcionales para configuración del build
ARG NODE_ENV=production
ENV NODE_ENV=$NODE_ENV

# ============================================
# DEBUG: Verificar variables de entorno antes del build
# ============================================
# Estos logs aparecerán en los logs del pipeline de Azure DevOps
# y nos permitirán ver exactamente qué valores tienen las ENV
RUN echo "==========================================" && \
    echo "[Dockerfile DEBUG] ==========================================" && \
    echo "[Dockerfile DEBUG] VERIFICACIÓN DE VARIABLES ANTES DEL BUILD" && \
    echo "[Dockerfile DEBUG] ==========================================" && \
    echo "[Dockerfile DEBUG] NODE_ENV=$NODE_ENV" && \
    echo "[Dockerfile DEBUG] -----------------------------------------" && \
    echo "[Dockerfile DEBUG] Variables NEXT_PUBLIC_* (una por línea):"

RUN echo "[Dockerfile DEBUG] NEXT_PUBLIC_POSTHOG_HOST='$NEXT_PUBLIC_POSTHOG_HOST'" && \
    echo "[Dockerfile DEBUG] NEXT_PUBLIC_POSTHOG_KEY='$NEXT_PUBLIC_POSTHOG_KEY'" && \
    echo "[Dockerfile DEBUG] NEXT_PUBLIC_SENTRY_DSN='$NEXT_PUBLIC_SENTRY_DSN'" && \
    echo "[Dockerfile DEBUG] NEXT_PUBLIC_TOTAL_BACKEND_URL='$NEXT_PUBLIC_TOTAL_BACKEND_URL'" && \
    echo "[Dockerfile DEBUG] NEXT_PUBLIC_TOTAL_SCI_API_URL='$NEXT_PUBLIC_TOTAL_SCI_API_URL'" && \
    echo "[Dockerfile DEBUG] NEXT_PUBLIC_SUPABASE_URL='$NEXT_PUBLIC_SUPABASE_URL'" && \
    echo "[Dockerfile DEBUG] NEXT_PUBLIC_SUPABASE_ANON_KEY='$NEXT_PUBLIC_SUPABASE_ANON_KEY'" && \
    echo "[Dockerfile DEBUG] NEXT_PUBLIC_TOTAL_IA_URL='$NEXT_PUBLIC_TOTAL_IA_URL'" && \
    echo "[Dockerfile DEBUG] NEXT_PUBLIC_TOTAL_IUVA_URL='$NEXT_PUBLIC_TOTAL_IUVA_URL'" && \
    echo "[Dockerfile DEBUG] NEXT_PUBLIC_TOTAL_TRANSITO_API_URL='$NEXT_PUBLIC_TOTAL_TRANSITO_API_URL'" && \
    echo "[Dockerfile DEBUG] NEXT_PUBLIC_TOTAL_URL='$NEXT_PUBLIC_TOTAL_URL'"

RUN echo "[Dockerfile DEBUG] -----------------------------------------" && \
    echo "[Dockerfile DEBUG] Verificando si hay variables con formato literal \$(VAR):"

RUN printenv | grep "^NEXT_PUBLIC_" | grep -E '\$\(|^\$' && \
    echo "[Dockerfile DEBUG] ⚠️  ENCONTRADAS variables con formato literal" || \
    echo "[Dockerfile DEBUG] ✅ No se encontraron variables con formato literal"

RUN echo "[Dockerfile DEBUG] -----------------------------------------" && \
    echo "[Dockerfile DEBUG] Todas las variables NEXT_PUBLIC_* (printenv):"

RUN printenv | grep "^NEXT_PUBLIC_" || echo "[Dockerfile DEBUG] ❌ NO se encontraron variables NEXT_PUBLIC_*"

RUN echo "[Dockerfile DEBUG] =========================================="

# Build de Next.js (genera .next/standalone para deployment optimizado)
# Agregar logs después del build para verificar qué se incluyó
RUN echo "[Dockerfile DEBUG] ==========================================" && \
    echo "[Dockerfile DEBUG] INICIANDO BUILD DE NEXT.JS" && \
    echo "[Dockerfile DEBUG] =========================================="

RUN npm run build

RUN echo "[Dockerfile DEBUG] ==========================================" && \
    echo "[Dockerfile DEBUG] BUILD COMPLETADO" && \
    echo "[Dockerfile DEBUG] Verificando si se generó .next/standalone:"

RUN test -d .next/standalone && \
    echo "[Dockerfile DEBUG] ✅ .next/standalone existe" || \
    echo "[Dockerfile DEBUG] ❌ .next/standalone NO existe"

RUN echo "[Dockerfile DEBUG] =========================================="

# Stage 3: Runner - Imagen final para producción
FROM node:20-alpine AS runner
WORKDIR /app

# Usuario no-root (requerido por OpenShift)
RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nextjs

# Variables de entorno que se usan en runtime
# NOTA: Variables sensibles se inyectan desde OpenShift Secrets
ENV NODE_ENV=production
ENV PORT=8080
ENV NEXT_TELEMETRY_DISABLED=1

# Copiar archivos necesarios para producción
# Next.js standalone crea un directorio .next/standalone con estructura específica
# BASADO EN: total_btn_checkout_frontend/Dockerfile líneas 58-60
# SEGURIDAD: Usar root:root como propietario y permisos de solo lectura/ejecución
# Esto mitiga el security hotspot docker:S6504 (non-root users modifying copied resources)
# --chmod=755 permite lectura y ejecución, pero no escritura para usuarios no-root
COPY --from=builder --chown=root:root --chmod=755 /app/.next/standalone ./
COPY --from=builder --chown=root:root --chmod=755 /app/.next/static ./.next/static
COPY --from=builder --chown=root:root --chmod=755 /app/public ./public

# Crear directorio .next/cache con permisos de escritura para el usuario nextjs
# Next.js necesita este directorio en tiempo de ejecución para el cache
# Este es el único directorio que necesita permisos de escritura (principio de inmutabilidad)
# NOTA: Los archivos de la aplicación (standalone, static, public) son inmutables y propiedad de root
RUN mkdir -p /app/.next/cache && \
    chown nextjs:nodejs /app/.next/cache && \
    chmod 775 /app/.next/cache

# Cambiar al usuario no-root (requerido por OpenShift security context)
USER nextjs

# Exponer puerto (OpenShift puede mapear a cualquier puerto externamente)
EXPOSE 8080

# Comando para iniciar Next.js en modo producción
# En modo standalone, el servidor está en server.js dentro del directorio standalone
# BASADO EN: total_btn_checkout_frontend/Dockerfile línea 70
CMD ["node", "server.js"]

