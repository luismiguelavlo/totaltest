# 🚀 TotalApp

## 📝 Descripción

Aplicación web para el pago de impuestos municipales y departamentales de vehículos. Desarrollada con arquitectura limpia (Clean Architecture) y patrones de diseño modernos para garantizar escalabilidad, mantenibilidad y seguridad.

## ✨ Características Principales

- 🔥 Pago de impuestos municipales
- ⚡ Pago de impuestos departamentales
- 🎯 Consulta de vigencias
- 💳 Procesamiento de pagos integrado
- 📊 Analytics y monitoreo en tiempo real
- 🛡️ Headers de seguridad robustos
- 📱 Diseño responsive con PrimeReact

## 🏗️ Arquitectura del Proyecto

### Clean Architecture

El proyecto sigue los principios de Clean Architecture con las siguientes capas:

```
src/
├── core/                    # 🎯 Capa de Dominio
│   ├── entities/           # Entidades de negocio
│   ├── use-cases/          # Casos de uso
│   └── handle-error/       # Manejo centralizado de errores
├── infraestructure/        # 🔌 Capa de Infraestructura
│   ├── interfaces/         # Interfaces de respuesta de APIs
│   └── mappers/           # Mappers para transformación de datos
├── config/                # ⚙️ Configuración y adaptadores
│   └── http/              # Adaptadores HTTP
├── hooks/                 # 🎣 Custom hooks de React
├── store/                 # 📦 Estado global (Redux Toolkit)
├── components/            # 🧩 Componentes reutilizables
└── app/                   # 📱 Páginas y componentes de la aplicación
```

### Patrones de Diseño Implementados

#### 1. **Adapter Pattern**

- `HttpAdapter`: Interfaz abstracta para adaptadores HTTP
- `AxiosAdapter`: Implementación concreta usando Axios
- Permite cambiar fácilmente entre diferentes clientes HTTP

#### 2. **Repository Pattern**

- Separación entre lógica de negocio y acceso a datos
- Interfaces bien definidas para operaciones de datos

#### 3. **Mapper Pattern**

- `ValidityMapper`: Transformación entre respuestas de API y entidades
- Separación clara entre datos externos e internos

#### 4. **Use Case Pattern**

- Casos de uso específicos para cada operación de negocio
- Lógica de negocio centralizada y reutilizable

## 🛠️ Tecnologías Utilizadas

### Frontend

- **Next.js 15.3.2** - Framework React con App Router
- **React 19.0.0** - Biblioteca de UI
- **TypeScript 5** - Tipado estático
- **PrimeReact 10.9.5** - Componentes UI
- **PrimeFlex 4.0.0** - Sistema de grid y utilidades CSS
- **Sass 1.87.0** - Preprocesador CSS

### Estado y Gestión

- **Redux Toolkit 2.8.1** - Estado global
- **React Redux 9.2.0** - Integración con React

### HTTP y APIs

- **Axios 1.9.0** - Cliente HTTP
- **@next/env 15.3.2** - Variables de entorno

### Monitoreo y Analytics

- **Sentry 9.17.0** - Error tracking y performance monitoring
- **PostHog 1.240.5** - Product analytics

### Utilidades

- **Framer Motion 12.10.5** - Animaciones
- **Canvas Confetti 1.9.3** - Efectos visuales
- **Animate.css 4.1.1** - Animaciones CSS

## 📁 Estructura Detallada del Proyecto

### Core (Dominio)

```
core/
├── entities/
│   └── validity.entity.ts          # Entidades de vigencias
├── use-cases/
│   ├── search-validity.use-cases.ts    # Búsqueda de vigencias
│   ├── generate-checkout.use-cases.ts  # Generación de checkout
│   └── get-token.use-cases.ts          # Autenticación
└── handle-error/
    └── handlerError.ts             # Manejo centralizado de errores
```

### Infraestructura

```
infraestructure/
├── interfaces/
│   ├── auth-sci-response.interface.ts
│   ├── checkout-sci-response.interface.ts
│   ├── checkout-total-response.interface.ts
│   └── validity-response.interface.ts
└── mappers/
    └── validity.mapper.ts          # Transformación de datos
```

### Configuración

```
config/
├── http/
│   ├── http.adapter.ts             # Interfaz abstracta HTTP
│   └── axios.adapter.ts            # Implementación Axios
├── total_backend.adapter.ts        # Adaptador backend principal
└── total-sci-api.adapter.ts        # Adaptador API SCI
```

### Estado Global

```
store/
├── store.ts                        # Configuración Redux
├── index.ts                        # Exportaciones
└── validities/
    └── validitySlice.ts            # Slice de vigencias
```

## 🔐 Seguridad

### Headers de Seguridad

- **X-Frame-Options: DENY** - Previene clickjacking
- **X-Content-Type-Options: nosniff** - Previene MIME sniffing
- **Content-Security-Policy** - Política completa de seguridad
- **Strict-Transport-Security** - Fuerza conexiones HTTPS
- **X-XSS-Protection** - Protección contra XSS
- **Permissions-Policy** - Control de permisos del navegador

### Validación y Sanitización

- Validación de placas con regex estricto
- Sanitización de emails con validación RFC
- Rate limiting client-side
- Prevención de XSS básica

### Gestión de Tokens

- Almacenamiento seguro en sessionStorage
- Expiración automática
- Limpieza automática en errores

## 🚀 Instalación y Configuración

### Prerrequisitos

- Node.js 18+
- npm o yarn
- Docker (opcional)

### Instalación Local

1. **Clonar el repositorio**

   ```bash
   git clone <repository-url>
   cd TotalApp
   ```

2. **Instalar dependencias**

   ```bash
   npm install
   ```

3. **Configurar variables de entorno**

   ```bash
   cp .env.template .env
   # Editar .env con las variables necesarias
   ```

4. **Variables de entorno requeridas**

   ```env
   NEXT_PUBLIC_POSTHOG_HOST=
   NEXT_PUBLIC_POSTHOG_KEY=
   NEXT_PUBLIC_SENTRY_DSN=
   UAPI=
   PAPI=
   NEXT_PUBLIC_TOTAL_SCI_API_URL=
   ```

5. **Ejecutar en desarrollo**
   ```bash
   npm run dev
   ```

### Docker

1. **Construir y ejecutar con Docker Compose**

   ```bash
   docker-compose up --build
   ```

2. **Ejecutar solo la aplicación**
   ```bash
   docker build -f Dockerfile.dev -t totalapp .
   docker run -p 8080:8080 totalapp
   ```

## 📜 Scripts Disponibles

```json
{
  "dev": "next dev",           # Desarrollo local
  "build": "next build",       # Construcción para producción
  "start": "next start",       # Servidor de producción
  "lint": "next lint"          # Linting del código
}
```

## 🔧 Configuración de Desarrollo

### Linting

- ESLint configurado para Next.js y TypeScript
- Reglas estrictas para mantener calidad de código

### TypeScript

- Configuración estricta habilitada
- Path mapping para imports limpios
- Tipado completo en toda la aplicación

### Estilos

- SCSS modules para estilos modulares
- PrimeFlex para utilidades CSS
- Diseño responsive y accesible

## 📊 Monitoreo y Analytics

### Sentry

- Error tracking en tiempo real
- Performance monitoring
- Source maps para debugging
- Integración con Vercel

### PostHog

- Product analytics
- Event tracking
- User behavior analysis
- A/B testing capabilities

## 🐳 Docker y Despliegue

### Dockerfile.dev

- Optimizado para desarrollo
- Hot reload habilitado
- Volúmenes para logs

### Docker Compose

- Servicio único con health checks
- Variables de entorno configuradas
- Red personalizada
- Volúmenes persistentes

### Producción

- Output standalone para Next.js
- Optimizaciones de build
- Headers de seguridad
- Monitoreo integrado

## 📄 Licencia

Este proyecto es privado y confidencial.

## 🆘 Soporte

Para soporte técnico, contactar al equipo de desarrollo.

---

**Desarrollado con ❤️ usando Clean Architecture y las mejores prácticas de desarrollo web moderno.**
