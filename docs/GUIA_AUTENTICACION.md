# Guía de Autenticación y Validación de Usuario

## 📋 Tabla de Contenidos

1. [Flujo de Inicio de Sesión](#flujo-de-inicio-de-sesión)
2. [Validación con `/api/protected/me`](#validación-con-apiprotectedme)
3. [Middleware de Protección](#middleware-de-protección)
4. [Componentes Clave](#componentes-clave)
5. [Ejemplos de Uso](#ejemplos-de-uso)

---

## 🔐 Flujo de Inicio de Sesión

### Diagrama de Flujo

```
Usuario → GoogleSignInButton → Google OAuth → /auth/callback → Middleware → Redirección
```

### Paso a Paso

#### 1. **Inicio del Proceso** (`app/page.tsx`)

El usuario visita la página principal (`/`) donde encuentra el componente `GoogleSignInButton`:

```12:28:app/page.tsx
          <p className="text-gray-600">
            Inicia sesión o regístrate con tu cuenta de Google
          </p>
        </div>

        {/* Authentication Sections */}
        <div className="space-y-8">
          {/* Login Section */}
          <div className="space-y-3">
            <h2 className="text-xl font-semibold text-gray-800">
              Iniciar Sesión
            </h2>
            <p className="text-sm text-gray-600">
              ¿Ya tienes una cuenta? Inicia sesión aquí
            </p>
            <GoogleSignInButton mode="signin" className="w-full" />
```

#### 2. **Click en el Botón** (`components/auth/GoogleSignInButton.tsx`)

Cuando el usuario hace clic en el botón, se ejecuta `handleGoogleSignIn`:

```25:47:components/auth/GoogleSignInButton.tsx
  const handleGoogleSignIn = async () => {
    try {
      setIsLoading(true)
      setError(null)

      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      })

      if (error) {
        setError(error.message)
        console.error('Error signing in with Google:', error)
      }
    } catch (err) {
      setError('An unexpected error occurred')
      console.error('Unexpected error:', err)
    } finally {
      setIsLoading(false)
    }
  }
```

**¿Qué sucede aquí?**
- Se crea un cliente de Supabase en el navegador
- Se inicia el flujo OAuth con Google
- Se especifica que después de autenticarse, Google redirigirá a `/auth/callback`

#### 3. **Redirección a Google OAuth**

El usuario es redirigido a la página de autenticación de Google. Google maneja:
- Verificación de identidad
- Permisos de la aplicación
- Generación de un código de autorización

#### 4. **Callback de OAuth** (`app/auth/callback/route.ts`)

Después de autenticarse con Google, el usuario es redirigido a `/auth/callback` con un código:

```10:42:app/auth/callback/route.ts
export async function GET(request: Request) {
  const requestUrl = new URL(request.url)
  const code = requestUrl.searchParams.get('code')
  const origin = requestUrl.origin

  if (code) {
    const supabase = await createClient()

    // Exchange the code for a session
    const { data, error } = await supabase.auth.exchangeCodeForSession(code)

    if (error) {
      console.error('Error exchanging code for session:', error)
      return NextResponse.redirect(`${origin}?error=auth_failed`)
    }

    if (data.user) {
      // Check if user has completed their profile
      const profileCompleted = data.user.user_metadata?.profile_completed === true

      if (profileCompleted) {
        // Existing user - redirect to welcome page
        return NextResponse.redirect(`${origin}/welcome`)
      } else {
        // New user - redirect to profile completion form
        return NextResponse.redirect(`${origin}/complete-profile`)
      }
    }
  }

  // If no code or something went wrong, redirect to home
  return NextResponse.redirect(`${origin}?error=no_code`)
}
```

**¿Qué sucede aquí?**
1. Se extrae el código de autorización de la URL
2. Se crea un cliente de Supabase en el servidor
3. Se intercambia el código por una sesión (esto crea las cookies de autenticación)
4. Se verifica si el usuario tiene el perfil completo
5. Se redirige según el estado del perfil:
   - **Perfil completo** → `/welcome`
   - **Perfil incompleto** → `/complete-profile`

#### 5. **Middleware Intercepta la Solicitud** (`middleware.ts`)

Antes de que la página se cargue, el middleware verifica el estado de autenticación:

```12:72:middleware.ts
export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({
            request,
          })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  // Refreshing the auth token
  const { data: { user } } = await supabase.auth.getUser()

  const { pathname } = request.nextUrl

  // Protected routes that require authentication
  const protectedRoutes = ['/welcome', '/complete-profile']
  const isProtectedRoute = protectedRoutes.some(route => pathname.startsWith(route))

  // Auth routes (login/register) that should redirect if already authenticated
  const authRoutes = ['/']
  const isAuthRoute = authRoutes.includes(pathname)

  // If trying to access protected route without authentication
  if (isProtectedRoute && !user) {
    const redirectUrl = request.nextUrl.clone()
    redirectUrl.pathname = '/'
    return NextResponse.redirect(redirectUrl)
  }

  // If authenticated user tries to access login page, redirect based on profile status
  if (isAuthRoute && user) {
    const redirectUrl = request.nextUrl.clone()
    const profileCompleted = user.user_metadata?.profile_completed === true

    if (profileCompleted) {
      redirectUrl.pathname = '/welcome'
    } else {
      redirectUrl.pathname = '/complete-profile'
    }

    return NextResponse.redirect(redirectUrl)
  }

  return supabaseResponse
}
```

**Funciones del Middleware:**
1. **Refresca el token de autenticación** automáticamente
2. **Protege rutas**: Si un usuario no autenticado intenta acceder a `/welcome` o `/complete-profile`, lo redirige a `/`
3. **Previene acceso duplicado**: Si un usuario autenticado intenta acceder a `/`, lo redirige según su estado de perfil

---

## 🔍 Validación con `/api/protected/me`

### ¿Qué es este endpoint?

El endpoint `/api/protected/me` actúa como un **proxy** entre tu aplicación Next.js y tu backend externo. Su función es:

1. Verificar que el usuario tenga una sesión activa en Supabase
2. Obtener el token de acceso de la sesión
3. Enviar ese token al backend externo en el endpoint `/auth/me`
4. Retornar la respuesta del backend

### Flujo de Validación

```
Cliente → /api/protected/me → Verifica Sesión Supabase → Backend /auth/me → Respuesta
```

### Implementación del Endpoint

```18:96:app/api/protected/me/route.ts
export async function GET(): Promise<NextResponse> {
  const endpoint = buildBackendEndpoint();

  if (!endpoint) {
    return NextResponse.json(
      {
        success: false,
        error: "Backend API URL is not configured",
      },
      { status: 500 }
    );
  }

  try {
    const supabase = await createClient();
    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.getSession();

    if (sessionError) {
      return NextResponse.json(
        {
          success: false,
          error: sessionError.message,
        },
        { status: 401 }
      );
    }

    if (!session?.access_token) {
      return NextResponse.json(
        {
          success: false,
          error: "No active Supabase session",
        },
        { status: 401 }
      );
    }

    const backendResponse = await fetch(endpoint, {
      method: "GET",
      headers: {
        Cookie: `access_token=${session.access_token}`,
        "Content-Type": "application/json",
      },
    });

    const body = await backendResponse.json().catch(() => null);

    if (!backendResponse.ok) {
      return NextResponse.json(
        {
          success: false,
          error: body?.error ?? "Backend request failed",
          message: body?.message,
        },
        { status: backendResponse.status }
      );
    }

    return NextResponse.json(
      {
        success: true,
        data: body,
        message: body?.message,
      },
      { status: backendResponse.status }
    );
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
```

### Pasos de Validación

1. **Verifica la configuración del backend**
   - Comprueba que `NEXT_PUBLIC_BACKEND_API_URL` esté configurado
   - Construye la URL del endpoint: `${BACKEND_URL}/auth/me`

2. **Obtiene la sesión de Supabase**
   ```typescript
   const supabase = await createClient();
   const { data: { session }, error } = await supabase.auth.getSession();
   ```

3. **Valida que exista una sesión activa**
   - Si no hay sesión → Retorna `401 Unauthorized`
   - Si hay error → Retorna el error con `401`

4. **Extrae el token de acceso**
   ```typescript
   const accessToken = session.access_token;
   ```

5. **Envía el token al backend**
   - Hace una petición GET al backend
   - Incluye el token en la cookie: `Cookie: access_token=${token}`

6. **Retorna la respuesta**
   - Si es exitosa → Retorna `{ success: true, data: ... }`
   - Si falla → Retorna `{ success: false, error: ... }`

### Respuestas del Endpoint

#### ✅ Usuario Autenticado (200)
```json
{
  "success": true,
  "data": {
    "id": "user-id",
    "email": "user@example.com",
    "name": "Usuario"
  },
  "message": "User authenticated successfully"
}
```

#### ❌ Usuario No Autenticado (401)
```json
{
  "success": false,
  "error": "No active Supabase session"
}
```

#### ❌ Error del Backend (500)
```json
{
  "success": false,
  "error": "Backend request failed",
  "message": "Error details from backend"
}
```

---

## 🛡️ Middleware de Protección

### Funciones Principales

El middleware (`middleware.ts`) se ejecuta en **cada solicitud** antes de que se procese la página. Sus funciones son:

#### 1. **Refresco Automático de Tokens**

```38:39:middleware.ts
  // Refreshing the auth token
  const { data: { user } } = await supabase.auth.getUser()
```

- Llama a `getUser()` que automáticamente refresca el token si es necesario
- Esto mantiene la sesión activa sin intervención del usuario

#### 2. **Protección de Rutas**

```43:56:middleware.ts
  // Protected routes that require authentication
  const protectedRoutes = ['/welcome', '/complete-profile']
  const isProtectedRoute = protectedRoutes.some(route => pathname.startsWith(route))

  // Auth routes (login/register) that should redirect if already authenticated
  const authRoutes = ['/']
  const isAuthRoute = authRoutes.includes(pathname)

  // If trying to access protected route without authentication
  if (isProtectedRoute && !user) {
    const redirectUrl = request.nextUrl.clone()
    redirectUrl.pathname = '/'
    return NextResponse.redirect(redirectUrl)
  }
```

**Lógica:**
- Si el usuario **NO está autenticado** y trata de acceder a una ruta protegida → Redirige a `/`

#### 3. **Prevención de Acceso Duplicado**

```58:70:middleware.ts
  // If authenticated user tries to access login page, redirect based on profile status
  if (isAuthRoute && user) {
    const redirectUrl = request.nextUrl.clone()
    const profileCompleted = user.user_metadata?.profile_completed === true

    if (profileCompleted) {
      redirectUrl.pathname = '/welcome'
    } else {
      redirectUrl.pathname = '/complete-profile'
    }

    return NextResponse.redirect(redirectUrl)
  }
```

**Lógica:**
- Si el usuario **SÍ está autenticado** y trata de acceder a `/`:
  - **Perfil completo** → Redirige a `/welcome`
  - **Perfil incompleto** → Redirige a `/complete-profile`

### Configuración del Matcher

```75:86:middleware.ts
export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
```

El middleware se ejecuta en **todas las rutas** excepto:
- Archivos estáticos de Next.js
- Imágenes optimizadas
- Favicon
- Archivos de imagen estáticos

---

## 🧩 Componentes Clave

### 1. Cliente de Supabase (Cliente)

```8:13:lib/supabase/client.ts
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}
```

**Uso:** Componentes del cliente (Client Components) que necesitan interactuar con Supabase en el navegador.

### 2. Cliente de Supabase (Servidor)

```9:34:lib/supabase/server.ts
export async function createClient() {
  const cookieStore = await cookies()

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch {
            // The `setAll` method was called from a Server Component.
            // This can be ignored if you have middleware refreshing
            // user sessions.
          }
        },
      },
    }
  )
}
```

**Uso:** Server Components, Server Actions y Route Handlers que necesitan acceder a la sesión del usuario.

---

## 💡 Ejemplos de Uso

### Ejemplo 1: Verificar Autenticación en un Componente Cliente

```typescript
'use client'

import { createClient } from '@/lib/supabase/client'
import { useEffect, useState } from 'react'

export default function MyComponent() {
  const [user, setUser] = useState(null)
  const supabase = createClient()

  useEffect(() => {
    const checkUser = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      setUser(user)
    }

    checkUser()
  }, [])

  if (!user) {
    return <div>No autenticado</div>
  }

  return <div>Bienvenido, {user.email}</div>
}
```

### Ejemplo 2: Usar `/api/protected/me` para Validar Usuario

```typescript
'use client'

import { useState } from 'react'

export default function UserValidator() {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [userData, setUserData] = useState(null)
  const [error, setError] = useState(null)

  const checkAuth = async () => {
    try {
      const response = await fetch('/api/protected/me', {
        method: 'GET',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
      })

      const data = await response.json()

      if (data.success) {
        setIsAuthenticated(true)
        setUserData(data.data)
        setError(null)
      } else {
        setIsAuthenticated(false)
        setUserData(null)
        setError(data.error)
      }
    } catch (err) {
      setIsAuthenticated(false)
      setError('Error de conexión')
    }
  }

  return (
    <div>
      <button onClick={checkAuth}>Verificar Autenticación</button>
      {isAuthenticated && userData && (
        <div>Usuario: {JSON.stringify(userData)}</div>
      )}
      {error && <div>Error: {error}</div>}
    </div>
  )
}
```

### Ejemplo 3: Componente de Ejemplo Real

El proyecto incluye un componente de prueba que muestra cómo usar el endpoint:

```20:57:components/ProtectedMeTester.tsx
  const handleFetch = async () => {
    try {
      setIsLoading(true);
      setResult(null);

      const response = await fetch(endpoint, {
        method: "GET",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
      });

      const body = await response.json().catch(() => null);

      if (!response.ok) {
        setResult({
          success: false,
          error: body?.error ?? "Request failed",
          message: body?.message,
        });
        return;
      }

      setResult({
        success: true,
        data: body,
        message: body?.message,
      });
    } catch (error) {
      setResult({
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      });
    } finally {
      setIsLoading(false);
    }
  };
```

**Puntos importantes:**
- Usa `credentials: 'include'` para enviar cookies
- Maneja errores apropiadamente
- Verifica `response.ok` antes de procesar datos

### Ejemplo 4: Verificar Autenticación en Server Component

```typescript
import { createClient } from '@/lib/supabase/server'

export default async function ServerComponent() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return <div>No autenticado</div>
  }

  return <div>Bienvenido, {user.email}</div>
}
```

---

## 🔑 Puntos Clave para Recordar

### ✅ Mejores Prácticas

1. **Siempre usa `credentials: 'include'`** cuando hagas fetch a `/api/protected/me`
2. **Maneja errores apropiadamente** - El endpoint puede retornar 401, 500, etc.
3. **Verifica `success` en la respuesta** antes de usar los datos
4. **Usa el cliente correcto**:
   - `createClient()` de `@/lib/supabase/client` para Client Components
   - `createClient()` de `@/lib/supabase/server` para Server Components

### ⚠️ Errores Comunes

1. **Olvidar `credentials: 'include'`** → El token no se envía
2. **No verificar `session?.access_token`** → Puede causar errores en el backend
3. **Usar el cliente incorrecto** → Puede causar problemas con cookies
4. **No manejar el caso de usuario no autenticado** → UX pobre

### 🔐 Seguridad

- El token de acceso se almacena en cookies HTTP-only (manejado por Supabase)
- El middleware refresca automáticamente los tokens expirados
- Las rutas protegidas son verificadas en el servidor antes de renderizar

---

## 📊 Resumen del Flujo Completo

```
┌─────────────────────────────────────────────────────────────┐
│                    FLUJO DE AUTENTICACIÓN                    │
└─────────────────────────────────────────────────────────────┘

1. Usuario visita / (página principal)
   ↓
2. Click en "Iniciar sesión con Google"
   ↓
3. Redirección a Google OAuth
   ↓
4. Usuario se autentica con Google
   ↓
5. Google redirige a /auth/callback?code=...
   ↓
6. Callback intercambia código por sesión
   ↓
7. Se crean cookies de autenticación
   ↓
8. Middleware verifica sesión y redirige:
   - Perfil completo → /welcome
   - Perfil incompleto → /complete-profile
   ↓
9. Usuario accede a página protegida
   ↓
10. Middleware valida sesión en cada request
    ↓
11. Si necesita validar con backend:
    - Cliente llama a /api/protected/me
    - Endpoint verifica sesión Supabase
    - Endpoint envía token al backend
    - Backend valida y retorna datos del usuario
```

---

## 🎯 Casos de Uso Comunes

### Caso 1: Verificar si el usuario está autenticado
```typescript
const response = await fetch('/api/protected/me')
const data = await response.json()
if (data.success) {
  // Usuario autenticado
} else {
  // Usuario no autenticado
}
```

### Caso 2: Obtener datos del usuario desde el backend
```typescript
const response = await fetch('/api/protected/me')
const { success, data } = await response.json()
if (success) {
  console.log('Datos del usuario:', data)
}
```

### Caso 3: Proteger una acción que requiere autenticación
```typescript
const performAction = async () => {
  const authCheck = await fetch('/api/protected/me')
  const { success } = await authCheck.json()
  
  if (!success) {
    alert('Debes iniciar sesión primero')
    return
  }
  
  // Continuar con la acción
}
```

---

## 📝 Notas Finales

- El sistema usa **Supabase** para manejar la autenticación OAuth
- El **middleware** protege las rutas automáticamente
- El endpoint `/api/protected/me` actúa como **proxy** hacia tu backend
- Los tokens se refrescan automáticamente gracias al middleware
- La sesión se mantiene mediante **cookies HTTP-only** (seguro)

Para más información sobre Supabase Auth, consulta la [documentación oficial](https://supabase.com/docs/guides/auth).

