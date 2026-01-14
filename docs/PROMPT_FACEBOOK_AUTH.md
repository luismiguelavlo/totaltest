# Prompt para Implementar Login y Registro con Facebook

Este documento contiene instrucciones detalladas para implementar autenticación OAuth con Facebook en una aplicación Next.js que ya tiene autenticación con Google usando Supabase, siguiendo exactamente el mismo patrón.

---

## Contexto

La aplicación ya tiene implementado:

- Login y registro con Google usando Supabase OAuth
- Un componente `GoogleSignInButton` que maneja la autenticación
- Un sistema de registro en backend que recibe datos del usuario
- Un flujo de completar perfil después del primer login OAuth
- Un backend API que acepta registro de usuarios con provider: `/api/auth/register/oauth/provider/:platform`

**Objetivo**: Agregar soporte para Facebook siguiendo exactamente el mismo patrón que Google, de manera que ambos providers funcionen de forma intercambiable.

---

## Estructura de Archivos Necesarios

### 1. Crear el Componente de Botón de Facebook

**Archivo**: `components/auth/FacebookSignInButton.tsx`

Este componente debe ser idéntico al `GoogleSignInButton.tsx` pero con las siguientes modificaciones:

- Cambiar el provider de `'google'` a `'facebook'`
- Cambiar los textos de "Google" a "Facebook"
- Cambiar el color del botón a `#1877F2` (color oficial de Facebook)
- Cambiar el SVG del icono por el icono oficial de Facebook
- Mantener toda la misma estructura, estados, manejo de errores y props

**Código completo del componente**:

```typescript
/**
 * Facebook Sign-In Button Component
 * Handles OAuth authentication with Facebook via Supabase
 * This is a GLOBAL component - reusable across features
 */

'use client';

import { createClient } from '@/lib/supabase/client';
import { useState } from 'react';

interface FacebookSignInButtonProps {
  mode?: 'signin' | 'signup';
  className?: string;
}

export default function FacebookSignInButton({ mode = 'signin', className = '' }: FacebookSignInButtonProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const supabase = createClient();

  const handleFacebookSignIn = async () => {
    try {
      setIsLoading(true);
      setError(null);

      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'facebook',
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (error) {
        setError(error.message);
      }
    } catch (err) {
      setError('An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  const buttonText = mode === 'signin' ? 'Iniciar sesión con Facebook' : 'Registrarse con Facebook';

  return (
    <div className="space-y-2">
      <button
        onClick={handleFacebookSignIn}
        disabled={isLoading}
        className={`
          flex items-center justify-center gap-3
          bg-[#1877F2] border border-[#1877F2] text-white
          px-6 py-3 rounded-lg
          hover:bg-[#166FE5] hover:border-[#166FE5]
          disabled:opacity-50 disabled:cursor-not-allowed
          transition-all duration-200
          font-medium
          shadow-sm hover:shadow
          ${className}
        `}
      >
        {isLoading ? (
          <>
            <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
            <span>Cargando...</span>
          </>
        ) : (
          <>
            <svg className="w-5 h-5" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" fill="currentColor">
              <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
            </svg>
            <span>{buttonText}</span>
          </>
        )}
      </button>

      {error && <p className="text-sm text-red-600 text-center">Error: {error}</p>}
    </div>
  );
}
```

**Cambios clave**:

- Línea 31: `provider: 'facebook'` (cambiar de 'google')
- Línea 50-51: Textos en español para Facebook
- Línea 58-59: Colores de Facebook `bg-[#1877F2]` y `border-[#1877F2]`
- Línea 60: Hover color `hover:bg-[#166FE5]`
- Línea 96-99: SVG del icono de Facebook (icono oficial)
- Línea 42: Función renombrada a `handleFacebookSignIn`

---

### 2. Actualizar Tipos TypeScript

**Archivo**: `types/user.ts`

Se necesita agregar soporte para múltiples providers OAuth.

**Cambios requeridos**:

1. **Agregar tipo `OAuthProvider`** después de la definición de `DocumentType`:

```typescript
/**
 * OAuth provider type
 */
export type OAuthProvider = 'google' | 'facebook';
```

2. **Actualizar la interfaz `BackendUserPayload`** para incluir:
   - Campo `facebookId?: string`
   - Campo `provider?: OAuthProvider`

**Código completo de la sección actualizada**:

```typescript
/**
 * OAuth provider type
 */
export type OAuthProvider = 'google' | 'facebook';

/**
 * Backend API payload for user registration
 */
export interface BackendUserPayload {
  authUserId: string;
  email: string;
  address: string;
  phoneNumber: string;
  department: string;
  documentType: DocumentType;
  documentNumber: string;
  acceptedPolicies: boolean;
  fullName: string;
  googleId?: string;
  facebookId?: string;
  provider?: OAuthProvider;
}
```

**Explicación**:

- `OAuthProvider`: Tipo que restringe los valores a 'google' o 'facebook'
- `facebookId`: ID del usuario en Facebook (equivalente a `googleId`)
- `provider`: Campo opcional que indica qué provider se usó para autenticación

---

### 3. Actualizar Utilidad de Backend API

**Archivo**: `lib/api/backend.ts`

Modificar la función `submitUserRegistration` para aceptar un parámetro de provider y construir la URL dinámicamente.

**Cambios requeridos**:

1. **Importar el tipo `OAuthProvider`**:

```typescript
import type { BackendUserPayload, BackendApiResponse, OAuthProvider } from '@/types/user';
```

2. **Modificar la firma de la función** para aceptar `provider` como segundo parámetro:

```typescript
export async function submitUserRegistration(
  payload: BackendUserPayload,
  provider: OAuthProvider = 'google'
): Promise<BackendApiResponse>;
```

3. **Actualizar la construcción de la URL** para usar el provider dinámicamente:

```typescript
const response = await fetch(`${backendUrl}/api/auth/register/oauth/provider/${provider}`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify(payload),
});
```

**Código completo de la función actualizada**:

```typescript
/**
 * Backend API utility for submitting user registration data
 */

import type { BackendUserPayload, BackendApiResponse, OAuthProvider } from '@/types/user';

/**
 * Submits user registration data to the backend API
 * @param payload User data to submit
 * @param provider OAuth provider (google, facebook, etc.)
 * @returns API response
 */
export async function submitUserRegistration(
  payload: BackendUserPayload,
  provider: OAuthProvider = 'google'
): Promise<BackendApiResponse> {
  const backendUrl = process.env.NEXT_PUBLIC_BACKEND_API_URL || 'http://localhost:3200';

  try {
    const response = await fetch(`${backendUrl}/api/auth/register/oauth/provider/${provider}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return {
        success: false,
        error: errorData.message || `HTTP error! status: ${response.status}`,
      };
    }

    const data = await response.json();
    return {
      success: true,
      message: data.message || 'User registration submitted successfully',
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred',
    };
  }
}
```

**Cambios clave**:

- Línea 5: Importar `OAuthProvider`
- Línea 15: Parámetro `provider` con valor por defecto `'google'`
- Línea 17: URL por defecto si no está configurada la variable de entorno
- Línea 20: URL construida dinámicamente: `/api/auth/register/oauth/provider/${provider}`

---

### 4. Actualizar Página de Completar Perfil

**Archivo**: `app/complete-profile/page.tsx`

Modificar la lógica para detectar automáticamente qué provider OAuth usó el usuario y enviar los datos correctos al backend.

**Cambios requeridos**:

1. **Importar `OAuthProvider`**:

```typescript
import type { RegistrationFormData, BackendUserPayload, DocumentType, OAuthProvider } from '@/types/user';
```

2. **Detectar el provider** antes de construir el payload:

```typescript
// Detect OAuth provider from user app_metadata or user_metadata
const providerId = user.app_metadata?.provider || user.user_metadata?.provider || 'google';
const provider: OAuthProvider = providerId === 'facebook' ? 'facebook' : 'google';

// Get provider-specific ID
const providerUserId = user.user_metadata?.provider_id || user.user_metadata?.sub || user.id;
```

3. **Actualizar el payload** para incluir el provider correcto:

```typescript
const payload: BackendUserPayload = {
  authUserId: user.id,
  email: user.email || '',
  address: formData.address.trim(),
  phoneNumber: formData.phoneNumber.trim(),
  department: formData.department.trim(),
  documentType: formData.documentType,
  documentNumber: formData.documentNumber.trim(),
  acceptedPolicies: formData.acceptedPolicies,
  fullName,
  provider,
  ...(provider === 'google' ? { googleId: providerUserId } : { facebookId: providerUserId }),
};
```

4. **Pasar el provider a la función de registro**:

```typescript
const backendResponse = await submitUserRegistration(payload, provider);
```

**Código completo de la sección actualizada** (dentro de `handleSubmit`):

```typescript
// Detect OAuth provider from user app_metadata or user_metadata
const providerId = user.app_metadata?.provider || user.user_metadata?.provider || 'google';
const provider: OAuthProvider = providerId === 'facebook' ? 'facebook' : 'google';

// Get provider-specific ID
const providerUserId = user.user_metadata?.provider_id || user.user_metadata?.sub || user.id;

// Prepare payload for backend API
const payload: BackendUserPayload = {
  authUserId: user.id,
  email: user.email || '',
  address: formData.address.trim(),
  phoneNumber: formData.phoneNumber.trim(),
  department: formData.department.trim(),
  documentType: formData.documentType,
  documentNumber: formData.documentNumber.trim(),
  acceptedPolicies: formData.acceptedPolicies,
  fullName,
  provider,
  ...(provider === 'google' ? { googleId: providerUserId } : { facebookId: providerUserId }),
};

// Submit to backend API with provider
const backendResponse = await submitUserRegistration(payload, provider);
```

**Explicación de la lógica**:

- `app_metadata.provider` es donde Supabase almacena el provider OAuth usado
- Si no se encuentra, se usa `user_metadata.provider` como fallback
- Por defecto, si no se detecta nada, se asume 'google' (compatibilidad hacia atrás)
- Se usa el spread operator `...()` para incluir condicionalmente `googleId` o `facebookId`

---

### 5. Actualizar Página Principal (Home)

**Archivo**: `app/page.tsx`

Agregar el botón de Facebook junto al botón de Google en las secciones de login y registro.

**Cambios requeridos**:

1. **Importar el componente**:

```typescript
import FacebookSignInButton from '@/components/auth/FacebookSignInButton';
```

2. **Agregar botones de Facebook** en ambas secciones (login y registro):

```typescript
<div className="space-y-3">
  <GoogleSignInButton mode="signin" className="w-full" />
  <FacebookSignInButton mode="signin" className="w-full" />
</div>
```

**Código completo de la sección actualizada**:

```typescript
import GoogleSignInButton from '@/components/auth/GoogleSignInButton';
import FacebookSignInButton from '@/components/auth/FacebookSignInButton';

export default function Home() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8 space-y-8">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Bienvenido</h1>
          <p className="text-gray-600">Inicia sesión o regístrate con tu cuenta de Google o Facebook</p>
        </div>

        {/* Authentication Sections */}
        <div className="space-y-8">
          {/* Login Section */}
          <div className="space-y-3">
            <h2 className="text-xl font-semibold text-gray-800">Iniciar Sesión</h2>
            <p className="text-sm text-gray-600">¿Ya tienes una cuenta? Inicia sesión aquí</p>
            <div className="space-y-3">
              <GoogleSignInButton mode="signin" className="w-full" />
              <FacebookSignInButton mode="signin" className="w-full" />
            </div>
          </div>

          {/* Divider */}
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-300" />
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-4 bg-white text-gray-500">o</span>
            </div>
          </div>

          {/* Register Section */}
          <div className="space-y-3">
            <h2 className="text-xl font-semibold text-gray-800">Registrarse</h2>
            <p className="text-sm text-gray-600">¿Nuevo usuario? Crea tu cuenta</p>
            <div className="space-y-3">
              <GoogleSignInButton mode="signup" className="w-full" />
              <FacebookSignInButton mode="signup" className="w-full" />
            </div>
          </div>
        </div>

        {/* Info Box */}
        <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <p className="text-sm text-blue-800">
            <span className="font-semibold">Nota:</span> Puedes iniciar sesión o registrarte con Google o Facebook. Si
            eres un usuario nuevo, se te pedirá que completes tu perfil después del registro.
          </p>
        </div>
      </div>
    </div>
  );
}
```

**Cambios clave**:

- Línea 2: Importar `FacebookSignInButton`
- Línea 14: Actualizar texto para mencionar ambos providers
- Líneas 28-31: Contenedor con ambos botones en login
- Líneas 52-55: Contenedor con ambos botones en registro
- Líneas 62-64: Actualizar nota informativa

---

## Configuración Necesaria en Supabase

Para que Facebook funcione, necesitas configurar el provider en el dashboard de Supabase:

1. **Ir a Supabase Dashboard** → Authentication → Providers
2. **Habilitar Facebook**:
   - Toggle "Enable Facebook provider"
   - Ingresar `App ID` de Facebook (desde Facebook Developers)
   - Ingresar `App Secret` de Facebook
   - Configurar los redirect URLs necesarios
3. **Configurar Facebook App** (en developers.facebook.com):
   - Agregar `https://<your-project-ref>.supabase.co/auth/v1/callback` como Redirect URI válido
   - Agregar tu dominio a las configuraciones de la app

---

## Configuración del Backend API

Tu backend debe aceptar requests en la siguiente ruta:

```
POST /api/auth/register/oauth/provider/:platform
```

Donde `:platform` puede ser:

- `google` - para usuarios de Google
- `facebook` - para usuarios de Facebook

---

## Checklist de Implementación

Sigue estos pasos en orden:

- [ ] **Paso 1**: Crear el archivo `components/auth/FacebookSignInButton.tsx` con el código proporcionado
- [ ] **Paso 2**: Actualizar `types/user.ts` agregando `OAuthProvider` y los campos `facebookId` y `provider`
- [ ] **Paso 3**: Actualizar `lib/api/backend.ts` para aceptar el parámetro `provider` y construir la URL dinámicamente
- [ ] **Paso 4**: Actualizar `app/complete-profile/page.tsx` para detectar el provider y enviar los datos correctos
- [ ] **Paso 5**: Actualizar `app/page.tsx` agregando los botones de Facebook
- [ ] **Paso 6**: Configurar Facebook en Supabase Dashboard (Providers → Facebook)
- [ ] **Paso 7**: Configurar Facebook App en developers.facebook.com
- [ ] **Paso 8**: Verificar que el backend API acepte requests en `/api/auth/register/oauth/provider/facebook`
- [ ] **Paso 9**: Probar el flujo completo:
  - [ ] Click en "Iniciar sesión con Facebook" → Redirige a Facebook → Vuelve a `/auth/callback`
  - [ ] Usuario nuevo → Redirige a `/complete-profile` → Envía datos al backend con provider `facebook`
  - [ ] Usuario existente → Redirige directamente a `/welcome`

---

## Notas Importantes

1. **Compatibilidad hacia atrás**: El código mantiene compatibilidad con usuarios de Google existentes. Si no se detecta un provider, se asume 'google' por defecto.

2. **Detección de Provider**: Supabase almacena el provider en `user.app_metadata.provider`. Si no está disponible ahí, se busca en `user.user_metadata.provider`.

3. **URL del Backend**: La URL por defecto es `http://localhost:3200` si no se configura `NEXT_PUBLIC_BACKEND_API_URL`. Ajusta según tu entorno.

4. **Tipos TypeScript**: Todos los cambios mantienen tipado fuerte de TypeScript para evitar errores en tiempo de compilación.

5. **Reutilización**: Este mismo patrón se puede usar para agregar otros providers (GitHub, Twitter, etc.) siguiendo los mismos pasos.

## Pruebas Recomendadas

1. **Flujo de Nuevo Usuario con Facebook**:

   - Click en "Registrarse con Facebook"
   - Autorizar en Facebook
   - Completar perfil
   - Verificar que los datos lleguen al backend con `provider: "facebook"` y `facebookId`

2. **Flujo de Usuario Existente con Facebook**:

   - Click en "Iniciar sesión con Facebook"
   - Autorizar en Facebook
   - Verificar redirección directa a `/welcome`

3. **Flujo Mixto**:
   - Registrar usuario con Google
   - Intentar iniciar sesión con Facebook (debe ser usuario diferente)
   - Verificar que cada provider mantiene su propia sesión

---

## Errores Comunes y Soluciones

### Error: "Facebook provider not enabled"

**Solución**: Habilitar Facebook en Supabase Dashboard → Authentication → Providers

### Error: "Invalid OAuth redirect URI"

**Solución**: Verificar que la Redirect URI en Facebook App incluya la URL de callback de Supabase

### Error: "Provider not found in user metadata"

**Solución**: Verificar que `user.app_metadata.provider` contenga el valor correcto. Si es necesario, forzar el tipo en el código.

### Error: "Backend API returns 404"

**Solución**: Verificar que la ruta del backend sea exactamente `/api/auth/register/oauth/provider/facebook` (no `/auth/register/...`)

---
