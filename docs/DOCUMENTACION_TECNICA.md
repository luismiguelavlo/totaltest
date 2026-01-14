# 📋 Documentación Técnica - TotalApp

## 1. Introducción

### Nombre del Proyecto

**TotalApp** - Sistema de Pago de Impuestos Municipales y Departamentales

### Descripción Breve

TotalApp es una aplicación web desarrollada en Next.js que permite a los usuarios realizar consultas de vigencias y pagos de impuestos municipales y departamentales de vehículos de manera fácil y rápida. La aplicación proporciona una interfaz moderna y responsiva para gestionar los trámites fiscales relacionados con vehículos.

### Público Objetivo

- **Usuarios finales**: Propietarios de vehículos que necesitan consultar y pagar impuestos municipales y departamentales
- **Administradores**: Personal encargado de la gestión y administración del sistema
- **Entidades gubernamentales**: Municipios y departamentos que requieren un sistema de recaudo de impuestos vehiculares

### Alcance

**Cubre el Frontend:**

- Interfaz de usuario para consulta de vigencias por placa o DNI
- Formularios de pago de impuestos municipales y departamentales
- Confirmación de pagos y generación de comprobantes
- Gestión de estados de carga y errores
- Integración con APIs externas para validación y procesamiento de pagos

## 2. Arquitectura del Proyecto

### Diagrama General de Estructura

```
TotalApp/
├── src/
│   ├── app/                    # App Router de Next.js 15
│   │   ├── (home)/            # Grupo de rutas principal
│   │   ├── confirmation-order/ # Páginas de confirmación
│   │   ├── api/               # API routes
│   │   └── _components/       # Componentes específicos de páginas
│   ├── components/            # Componentes reutilizables
│   │   └── commons/           # Componentes comunes (Header, Footer, etc.)
│   ├── core/                  # Lógica de negocio
│   │   ├── entities/          # Entidades del dominio
│   │   ├── use-cases/         # Casos de uso
│   │   └── handle-error/      # Manejo de errores
│   ├── config/                # Configuraciones
│   │   └── http/              # Adaptadores HTTP
│   ├── hooks/                 # Custom hooks de React
│   ├── store/                 # Estado global (Redux Toolkit)
│   └── infraestructure/       # Interfaces y mappers
├── public/                    # Archivos estáticos
└── logs/                      # Logs de la aplicación
```

### Framework y Librerías Principales

**Framework Principal:**

- **Next.js 15.3.2** - Framework de React con App Router
- **React 19.0.0** - Biblioteca de interfaz de usuario

**Librerías de UI:**

- **PrimeReact 10.9.5** - Biblioteca de componentes UI
- **PrimeFlex 4.0.0** - Sistema de utilidades CSS
- **PrimeIcons 7.0.0** - Iconografía
- **Framer Motion 12.10.5** - Animaciones
- **Animate.css 4.1.1** - Animaciones CSS

**Estado y Gestión:**

- **Redux Toolkit 2.8.1** - Gestión de estado global
- **React Redux 9.2.0** - Integración de Redux con React

**HTTP y APIs:**

- **Axios 1.9.0** - Cliente HTTP

**Monitoreo y Analytics:**

- **Sentry 9.17.0** - Monitoreo de errores
- **PostHog 1.240.5** - Analytics y product analytics

**Utilidades:**

- **Canvas Confetti 1.9.3** - Efectos visuales
- **Sass 1.87.0** - Preprocesador CSS
- **TypeScript 5** - Tipado estático

### Justificación de Elecciones Técnicas

**Next.js 15:**

- App Router para mejor rendimiento y SEO
- Server-side rendering para mejor experiencia de usuario
- Optimización automática de imágenes y bundles
- Configuración de seguridad avanzada

**PrimeReact:**

- Componentes accesibles y bien documentados
- Sistema de temas personalizable
- Compatibilidad con TypeScript
- Componentes empresariales robustos

**Redux Toolkit:**

- Gestión de estado predecible
- Herramientas de desarrollo avanzadas
- Reducción de boilerplate code
- Integración con React DevTools

**Sentry + PostHog:**

- Monitoreo completo de errores y performance
- Analytics para mejorar la experiencia de usuario
- Integración nativa con Next.js

## 3. Requisitos

### 3.1 Requisitos Funcionales

#### RF-001: Consulta de Vigencias por Placa

- **ID**: RF-001
- **Descripción**: El sistema debe permitir consultar vigencias de impuestos vehiculares mediante número de placa
- **Prioridad**: Alta
- **Criterios de Aceptación**:
  - El usuario puede ingresar un número de placa válido
  - El sistema valida el formato de la placa
  - El sistema muestra los resultados de la consulta
  - El sistema maneja casos de placa no encontrada

#### RF-002: Consulta de Vigencias por DNI

- **ID**: RF-002
- **Descripción**: El sistema debe permitir consultar vigencias de impuestos vehiculares mediante número de DNI
- **Prioridad**: Alta
- **Criterios de Aceptación**:
  - El usuario puede ingresar un número de DNI válido
  - El sistema valida el formato del DNI
  - El sistema muestra los resultados de la consulta
  - El sistema maneja casos de DNI no encontrado

#### RF-003: Selección de Impuestos a Pagar

- **ID**: RF-003
- **Descripción**: El usuario debe poder seleccionar qué impuestos desea pagar de la lista de vigencias
- **Prioridad**: Alta
- **Criterios de Aceptación**:
  - El usuario puede seleccionar múltiples impuestos
  - El sistema calcula el total a pagar
  - El sistema permite deseleccionar impuestos
  - El sistema valida que al menos un impuesto esté seleccionado

#### RF-004: Generación de Resumen de Pago

- **ID**: RF-004
- **Descripción**: El sistema debe generar un resumen detallado de los impuestos seleccionados para pago
- **Prioridad**: Media
- **Criterios de Aceptación**:
  - Muestra lista de impuestos seleccionados
  - Calcula total a pagar
  - Muestra información del vehículo
  - Permite confirmar o modificar la selección

#### RF-005: Confirmación de Pago

- **ID**: RF-005
- **Descripción**: El usuario debe poder confirmar el pago de los impuestos seleccionados
- **Prioridad**: Alta
- **Criterios de Aceptación**:
  - El usuario confirma los datos de pago
  - El sistema procesa la transacción
  - El sistema genera comprobante de pago
  - El sistema notifica el resultado del pago

#### RF-006: Navegación entre Secciones

- **ID**: RF-006
- **Descripción**: El usuario debe poder navegar entre las diferentes secciones de la aplicación
- **Prioridad**: Media
- **Criterios de Aceptación**:
  - Navegación fluida entre páginas
  - Mantenimiento del estado de navegación
  - Posibilidad de regresar a consultas anteriores
  - Breadcrumbs para orientación del usuario

### 3.2 Requisitos No Funcionales

#### RNF-001: Rendimiento

- **ID**: RNF-001
- **Descripción**: La aplicación debe cumplir con estándares de rendimiento específicos
- **Prioridad**: Alta
- **Especificaciones**:
  - Tiempo de carga inicial: < 3 segundos
  - Tiempo de respuesta de consultas: < 2 segundos
  - Tiempo de respuesta de pagos: < 5 segundos
  - Optimización de imágenes y assets estáticos
  - Implementación de lazy loading para componentes

#### RNF-002: Accesibilidad

- **ID**: RNF-002
- **Descripción**: La aplicación debe cumplir con estándares de accesibilidad WCAG 2.1 AA
- **Prioridad**: Alta
- **Especificaciones**:
  - Contraste de colores mínimo 4.5:1 para texto normal
  - Navegación completa por teclado
  - Etiquetas ARIA apropiadas en todos los elementos interactivos
  - Textos alternativos en todas las imágenes
  - Estructura semántica HTML correcta

#### RNF-003: Responsive Design

- **ID**: RNF-003
- **Descripción**: La aplicación debe ser completamente funcional en dispositivos móviles y tablets
- **Prioridad**: Alta
- **Especificaciones**:
  - Compatibilidad con pantallas desde 320px hasta 1920px
  - Touch-friendly en dispositivos móviles (mínimo 44px para elementos táctiles)
  - Diseño adaptable a diferentes orientaciones
  - Optimización de formularios para dispositivos móviles

#### RNF-004: Compatibilidad de Navegadores

- **ID**: RNF-004
- **Descripción**: La aplicación debe funcionar correctamente en navegadores modernos
- **Prioridad**: Media
- **Especificaciones**:
  - Chrome: versión 90 o superior
  - Firefox: versión 88 o superior
  - Safari: versión 14 o superior
  - Edge: versión 90 o superior
  - Funcionalidad degradada en navegadores más antiguos

#### RNF-005: Seguridad

- **ID**: RNF-005
- **Descripción**: La aplicación debe implementar medidas de seguridad robustas
- **Prioridad**: Alta
- **Especificaciones**:
  - Headers de seguridad configurados (HSTS, CSP, X-Frame-Options)
  - Validación y sanitización de entrada de datos
  - Protección contra ataques XSS y CSRF
  - Encriptación de datos sensibles en tránsito (HTTPS)
  - Timeouts de sesión apropiados

#### RNF-006: Disponibilidad

- **ID**: RNF-006
- **Descripción**: La aplicación debe mantener alta disponibilidad
- **Prioridad**: Media
- **Especificaciones**:
  - Tiempo de actividad (uptime): > 99.5%
  - Recuperación automática de errores
  - Manejo graceful de fallos de API
  - Página de error personalizada para errores 404 y 500

#### RNF-007: Escalabilidad

- **ID**: RNF-007
- **Descripción**: La aplicación debe ser capaz de manejar incrementos en la carga de usuarios
- **Prioridad**: Media
- **Especificaciones**:
  - Soporte para múltiples usuarios concurrentes
  - Optimización de consultas a APIs externas
  - Implementación de caching apropiado
  - Arquitectura preparada para escalado horizontal

#### RNF-008: Mantenibilidad

- **ID**: RNF-008
- **Descripción**: El código debe ser mantenible y extensible
- **Prioridad**: Media
- **Especificaciones**:
  - Cobertura de pruebas: > 80%
  - Documentación de código completa
  - Estructura modular y reutilizable
  - Convenciones de nomenclatura consistentes
  - Logging estructurado para debugging

## 4. Diseño de la Interfaz

### 4.1 Prototipo de Interfaz

**Prototipo Web Total - Figma:**

- **URL del Prototipo**: [https://www.figma.com/proto/BeTp7h9Qd4NIRFZgzWgYmV/TOTAL---Casa-del-Libro?page-id=0%3A1&node-id=5484-46047&viewport=770%2C-3252%2C0.1&t=qdkfKCmY1gX7pBQP-1&scaling=min-zoom&content-scaling=fixed&starting-point-node-id=5484%3A46047&show-proto-sidebar=1](https://www.figma.com/proto/BeTp7h9Qd4NIRFZgzWgYmV/TOTAL---Casa-del-Libro?page-id=0%3A1&node-id=5484-46047&viewport=770%2C-3252%2C0.1&t=qdkfKCmY1gX7pBQP-1&scaling=min-zoom&content-scaling=fixed&starting-point-node-id=5484%3A46047&show-proto-sidebar=1)
- **Tipo**: Prototipo interactivo web
- **Plataforma**: Figma
- **Versión**: Prototipo de alta fidelidad
- **Estado**: Aprobado para desarrollo

**Características del Prototipo:**

- Diseño responsivo para diferentes dispositivos
- Flujo completo de usuario desde consulta hasta pago
- Interacciones y micro-animaciones definidas
- Estados de carga y error incluidos
- Componentes reutilizables documentados

**Notas de Implementación:**

- El prototipo sirve como referencia visual para el desarrollo
- Los componentes deben implementarse siguiendo la guía de estilos
- Las interacciones deben replicarse fielmente en el código
- Los breakpoints responsivos están definidos en el prototipo

### 4.2 Guía de Estilos

**Paleta de Colores:**

```scss
// Colores principales
--main-1: #A5FEFF    // Color principal
--main-2: #62FAFE    // Hover principal
--main-3: #1BECF5    // Active principal
--main-4: #073A46    // Disabled principal

// Colores de estado
--green-1: #DDFAE3   // Éxito claro
--green-2: #04C759   // Éxito
--red-1: #FEE2E3     // Error claro
--red-2: #F67277     // Error

// Colores de fondo
--bg-0: #5FB1FF      // Fondo claro
--bg-10: #020F1D     // Fondo oscuro
```

**Tipografías:**

- **Geist Sans** - Fuente principal para texto
- **Geist Mono** - Fuente para código y datos técnicos

**Espaciados:**

- Sistema de espaciado basado en múltiplos de 8px
- Padding de botones: 0.8rem 1.2rem
- Margen entre secciones: 2rem

### Sistema de Diseño

**PrimeReact como Base:**

- Componentes predefinidos y accesibles
- Sistema de temas personalizado
- Utilidades de PrimeFlex para layout

**Componentes Principales:**

- **Header** - Navegación principal y logo
- **SearcherVehicles** - Formulario de búsqueda
- **SearcherContentCard** - Resultados de consulta
- **MunicipalTaxCard** - Tarjeta de impuestos municipales
- **PaymentsSummaryCard** - Resumen de pagos
- **Footer** - Información de contacto y enlaces

### Jerarquía de Componentes

```
App
├── CustomProvider (Redux + PostHog)
├── Layout
│   ├── Header
│   ├── Main Content
│   └── Footer
└── Pages
    ├── Home
    │   ├── SearcherVehicles
    │   ├── SearcherContentCard
    │   └── SearcherFooter
    └── ConfirmationOrder
        ├── HeaderBack
        ├── PaymentsSummaryCard
        ├── PaymentsSummaryForm
        └── PaymentsSummaryFooter
```

## 5. Flujo de Navegación

### Mapa de Pantallas

```
Inicio (/)
├── Consulta de Vigencias
│   ├── Ingreso de Placa/DNI
│   ├── Resultados de Consulta
│   └── Selección de Impuestos
├── Confirmación de Orden (/confirmation-order)
│   ├── Resumen de Pagos
│   ├── Formulario de Confirmación
│   └── Confirmación Final
├── Pago Exitoso (/confirmation-payment)
└── Error de Pago (/error-payment)
```

### Rutas Definidas

- `/` - Página principal con consulta de vigencias
- `/confirmation-order` - Confirmación de orden de pago
- `/confirmation-payment` - Página de pago exitoso
- `/error-payment` - Página de error en pago
- `/api/*` - Endpoints de API

### Manejo de Estado y Flujo de Datos

**Redux Toolkit:**

```typescript
// Store principal
{
  validity: ValidityState; // Estado de consultas de vigencias
}

// Slice de vigencias
interface ValidityState {
  data: Validity | null;
  loading: boolean;
  error: string | null;
}
```

**Custom Hooks:**

- `useSearch` - Gestión de consultas de vigencias
- `useGetToken` - Obtención de tokens de autenticación
- `useCheckout` - Proceso de checkout y pagos

**Flujo de Datos:**

1. Usuario ingresa placa/DNI
2. Hook `useSearch` dispara acción Redux
3. Use case `searchValidity` hace llamada a API
4. Mapper convierte respuesta a entidad
5. Estado se actualiza en Redux
6. Componentes se re-renderizan con nuevos datos

## 6. Integraciones

### APIs que Consume el Frontend

**Total SCI API:**

- **Base URL**: Configurada en variables de entorno
- **Endpoint principal**: `/TotalApp/DeudaPlaca/127`
- **Método**: POST
- **Autenticación**: Bearer Token

**Estructura de Request:**

```typescript
{
  idCliente: "127",
  placa: string
}
```

**Estructura de Response:**

```typescript
interface ValidityResponse {
  // Estructura de respuesta de la API
  // Mapeada a entidad Validity
}
```

### Manejo de Autenticación

- **JWT Bearer Token** para autenticación
- Tokens obtenidos dinámicamente según necesidad
- Manejo de expiración de tokens
- Reintentos automáticos en caso de token expirado

### Estrategias de Manejo de Errores

**Niveles de Error:**

1. **Errores de Red** - Problemas de conectividad
2. **Errores de API** - Respuestas de error del servidor
3. **Errores de Validación** - Datos incorrectos
4. **Errores de Negocio** - Lógica de aplicación

**Manejo de Errores:**

```typescript
// Handler centralizado de errores
const handleError = (error: any) => {
  // Procesamiento y categorización de errores
  // Retorna error estructurado
};
```

**Loaders y Estados de Carga:**

- Componente `Loading` reutilizable
- Estados de loading en Redux
- Skeleton loaders para mejor UX
- Timeouts para operaciones largas

## 7. Instalación y Ejecución

### Requisitos Previos

- **Node.js**: 18.x o superior
- **npm**: 9.x o superior
- **Git**: Para clonar el repositorio

### Pasos de Instalación

**1. Clonar el Repositorio:**

```bash
git clone <repository-url>
cd TotalApp
```

**2. Instalar Dependencias:**

```bash
npm install
```

**3. Configurar Variables de Entorno:**
Crear archivo `.env.local` con las siguientes variables:

```env
# API Configuration
NEXT_PUBLIC_TOTAL_SCI_API_URL=http://pagossi.sycpruebas.com/SCITOTAL
UAPI=usr_total_fintrace
PAPI=PruebasTotal123

# Analytics
NEXT_PUBLIC_POSTHOG_KEY=
NEXT_PUBLIC_POSTHOG_HOST=

# Monitoring
NEXT_PUBLIC_SENTRY_DSN=your_sentry_dsn
```

**4. Ejecutar en Desarrollo:**

```bash
npm run dev
```

**5. Construir para Producción:**

```bash
npm run build
npm start
```

### Docker

**Construir Imagen:**

```bash
docker build -t totalapp .
```

**Ejecutar con Docker Compose:**

```bash
docker-compose up -d
```

**Variables de Entorno en Docker:**

```bash
docker run -e UAPI=usr_total_fintrace -e PAPI=PruebasTotal123 -p 8080:8080 totalapp
```

### Scripts Disponibles

- `npm run dev` - Servidor de desarrollo
- `npm run build` - Construcción para producción
- `npm run start` - Servidor de producción
- `npm run lint` - Linting del código

### Configuración de Desarrollo

- **Puerto**: 3000 (desarrollo), 8080 (producción)
- **Hot Reload**: Habilitado en desarrollo
- **TypeScript**: Configurado con strict mode
- **ESLint**: Configuración Next.js estándar

## 8. Despliegue y Producción

### 8.1 Arquitectura de Despliegue

**Plataforma de Despliegue:**

- **OpenShift Container Platform** - Plataforma de contenedores empresarial
- **Azure DevOps** - Pipeline de CI/CD
- **Docker** - Contenedorización de la aplicación

**Arquitectura de Infraestructura:**

```
Azure DevOps Pipeline
    ↓
Build & Test
    ↓
Push to Container Registry
    ↓
OpenShift Deployment
    ↓
Load Balancer
    ↓
Application Pods (3 replicas)
```

### 8.2 Configuración de OpenShift

**Configuración de Recursos:**

- **Replicas**: 3 pods para alta disponibilidad
- **Strategy**: RollingUpdate con 25% de disponibilidad
- **Health Checks**: Configurados automáticamente
- **Resource Limits**: Definidos según necesidades

### 8.3 Pipeline de Azure DevOps

**Estructura del Pipeline:**

```yaml
# azure-pipelines.yml
trigger:
  - main
  - develop

variables:
  imageRepository: "total-app"
  containerRegistry: "openshift-registry"
  dockerfilePath: "**/Dockerfile"
  tag: "$(Build.BuildId)"

stages:
  - stage: Build
    displayName: "Build and Test"
    jobs:
      - job: Build
        displayName: "Build Application"
        pool:
          vmImage: "ubuntu-latest"
        steps:
          - task: NodeTool@0
            inputs:
              versionSpec: "18.x"
            displayName: "Install Node.js"

          - script: |
              npm ci
            displayName: "Install Dependencies"

          - script: |
              npm run lint
              npm run build
            displayName: "Build and Test"

          - task: Docker@2
            inputs:
              containerRegistry: "$(containerRegistry)"
              repository: "$(imageRepository)"
              command: "buildAndPush"
              Dockerfile: "$(dockerfilePath)"
              tags: |
                $(tag)
                latest
            displayName: "Build and Push Docker Image"

  - stage: Deploy
    displayName: "Deploy to OpenShift"
    dependsOn: Build
    condition: succeeded()
    jobs:
      - deployment: Deploy
        displayName: "Deploy to Production"
        environment: "production"
        strategy:
          runOnce:
            deploy:
              steps:
                - task: KubernetesManifest@0
                  inputs:
                    action: "deploy"
                    kubernetesServiceConnection: "openshift-connection"
                    manifests: |
                      $(Pipeline.Workspace)/k8s/deployment.yaml
                      $(Pipeline.Workspace)/k8s/service.yaml
                      $(Pipeline.Workspace)/k8s/route.yaml
                    containers: |
                      $(imageRepository):$(tag)
```

**Configuración de Variables de Entorno:**

- **ConfigMap**: `env-py-total` para variables de aplicación
- **Secrets**: Para credenciales sensibles
- **Proxy**: Configurado para entorno corporativo

### 8.4 Monitoreo y Observabilidad

**Health Checks:**

- **Liveness Probe**: Verifica que la aplicación esté ejecutándose
- **Readiness Probe**: Verifica que la aplicación esté lista para recibir tráfico
- **Startup Probe**: Para aplicaciones con tiempo de inicio largo

**Logging:**

- **Centralized Logging**: Integración con sistema de logs corporativo
- **Structured Logging**: Formato JSON para mejor análisis
- **Log Aggregation**: Recopilación centralizada de logs

**Metrics:**

- **Application Metrics**: Métricas de rendimiento de la aplicación
- **Infrastructure Metrics**: Uso de CPU, memoria, red
- **Business Metrics**: KPIs específicos del negocio

### 8.6 Seguridad y Compliance

**Network Security:**

- **Network Policies**: Restricciones de tráfico entre pods
- **Service Mesh**: Istio para control de tráfico avanzado
- **TLS Termination**: En el ingress controller

**Container Security:**

- **Image Scanning**: Análisis de vulnerabilidades en imágenes
- **Runtime Security**: Monitoreo de comportamiento de contenedores
- **Secrets Management**: Gestión segura de credenciales

**Compliance:**

- **RBAC**: Control de acceso basado en roles
- **Audit Logging**: Registro de todas las acciones administrativas
- **Data Protection**: Cumplimiento con regulaciones de datos

### 8.7 Escalabilidad y Performance

**Auto-scaling:**

```yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: total-app-hpa
  namespace: pry-total
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: total-app
  minReplicas: 3
  maxReplicas: 10
  metrics:
    - type: Resource
      resource:
        name: cpu
        target:
          type: Utilization
          averageUtilization: 70
    - type: Resource
      resource:
        name: memory
        target:
          type: Utilization
          averageUtilization: 80
```

**Resource Management:**

- **CPU Limits**: Definidos según análisis de carga
- **Memory Limits**: Basados en uso real de la aplicación
- **Storage**: Persistent volumes para datos que requieren persistencia

### 8.8 Disaster Recovery

**Backup Strategy:**

- **Application Data**: Backup regular de configuraciones
- **Configuration**: Versionado de configuraciones en Git
- **Infrastructure**: Backup de recursos de OpenShift

**Recovery Procedures:**

- **RTO (Recovery Time Objective)**: < 15 minutos
- **RPO (Recovery Point Objective)**: < 1 hora
- **Automated Recovery**: Scripts de recuperación automatizada

### 8.9 Optimizaciones de Producción

**Performance Optimizations:**

- **CDN**: Distribución de contenido estático
- **Caching**: Múltiples niveles de cache
- **Compression**: Compresión gzip/brotli para assets
- **Image Optimization**: Optimización automática de imágenes

**Monitoring Stack:**

- **Sentry**: Error tracking y performance monitoring
- **PostHog**: Product analytics y user behavior
- **Prometheus**: Métricas de infraestructura
- **Grafana**: Dashboards de monitoreo

---

## 9. Anexos

### Anexo A: Prototipo de Figma

**Información del Prototipo:**

- **Título**: TOTAL - Casa del Libro
- **Plataforma**: Figma
- **Tipo**: Prototipo interactivo web
- **URL de Acceso**: [Prototipo Web Total](https://www.figma.com/proto/BeTp7h9Qd4NIRFZgzWgYmV/TOTAL---Casa-del-Libro?page-id=0%3A1&node-id=5484-46047&viewport=770%2C-3252%2C0.1&t=qdkfKCmY1gX7pBQP-1&scaling=min-zoom&content-scaling=fixed&starting-point-node-id=5484%3A46047&show-proto-sidebar=1)

**Contenido del Prototipo:**

- **Pantallas Principales**:

  - Página de inicio con formulario de consulta
  - Resultados de consulta de vigencias
  - Selección de impuestos a pagar
  - Resumen de pago y confirmación
  - Páginas de éxito y error de pago

- **Componentes Diseñados**:

  - Header con navegación
  - Formularios de búsqueda
  - Tarjetas de impuestos
  - Botones y elementos interactivos
  - Estados de carga y error

- **Flujos de Usuario**:
  - Consulta por placa de vehículo
  - Consulta por DNI
  - Proceso de selección y pago
  - Navegación entre secciones

**Instrucciones de Uso:**

1. Acceder al enlace del prototipo
2. Navegar por las diferentes pantallas
3. Interactuar con los elementos para ver las animaciones
4. Probar los flujos completos de usuario
5. Revisar los estados responsivos en diferentes dispositivos

**Notas para Desarrollo:**

- El prototipo debe ser la referencia principal para el diseño visual
- Todos los componentes deben implementarse siguiendo las especificaciones del prototipo
- Las interacciones y micro-animaciones deben replicarse fielmente
- Los colores, tipografías y espaciados están definidos en el sistema de diseño de Figma

### Anexo B: Documentación de Despliegue

**Información de Infraestructura:**

- **Plataforma**: OpenShift Container Platform
- **Pipeline**: Azure DevOps
- **Registry**: OpenShift Internal Registry
- **Namespace**: pry-total
- **Environment**: Production

**Recursos de Despliegue:**

- **Replicas**: 3 pods
- **Strategy**: RollingUpdate (25% maxSurge, 25% maxUnavailable)
- **Image Pull Policy**: IfNotPresent
- **Termination Grace Period**: 30 segundos

**Variables de Entorno Configuradas:**

- **ConfigMap**: env-py-total
- **Runtime Config**: env-js (montado como volumen)
- **Secrets**: Para credenciales sensibles

**Monitoreo y Observabilidad:**

- **Health Checks**: Configurados automáticamente
- **Logging**: Centralizado en sistema corporativo
- **Metrics**: Prometheus + Grafana
- **Error Tracking**: Sentry integrado

**Seguridad:**

- **RBAC**: Control de acceso basado en roles
- **Network Policies**: Restricciones de tráfico
- **Image Scanning**: Análisis de vulnerabilidades
- **Secrets Management**: Gestión segura de credenciales

**Escalabilidad:**

- **Auto-scaling**: HorizontalPodAutoscaler configurado
- **Min Replicas**: 3
- **Max Replicas**: 10
- **CPU Threshold**: 70%
- **Memory Threshold**: 80%

**Disaster Recovery:**

- **RTO**: < 15 minutos
- **RPO**: < 1 hora
- **Backup Strategy**: Configuraciones versionadas en Git
- **Recovery Procedures**: Automatizadas

---

**Versión del Documento**: 1.0  
**Fecha de Creación**: Diciembre 2024  
**Última Actualización**: Diciembre 2024  
**Mantenido por**: Equipo de Desarrollo TotalApp
