# Guía de Implementación OAuth para Frontend

## 📋 Tabla de Contenidos

1. [Resumen del Flujo](#resumen-del-flujo)
2. [Configuración Inicial](#configuración-inicial)
3. [Implementación Paso a Paso](#implementación-paso-a-paso)
4. [Utilidades PKCE](#utilidades-pkce)
5. [Componentes de UI](#componentes-de-ui)
6. [Manejo de Errores](#manejo-de-errores)
7. [Protección de Rutas](#protección-de-rutas)
8. [Ejemplos Completos](#ejemplos-completos)

---

## Resumen del Flujo

### Flujo OAuth con PKCE (Proof Key for Code Exchange)

```
┌─────────────┐
│   Usuario   │
│ Click Login │
└──────┬──────┘
       │
       ▼
┌─────────────────────────────────────────────────────────┐
│ 1. Frontend: Generar Code Verifier y Code Challenge    │
│    - code_verifier: Random string (43-128 chars)       │
│    - code_challenge: SHA256(code_verifier)             │
│    - Guardar code_verifier en sessionStorage           │
└──────┬──────────────────────────────────────────────────┘
       │
       ▼
┌─────────────────────────────────────────────────────────┐
│ 2. Frontend → Supabase: Iniciar OAuth con PKCE         │
│    supabase.auth.signInWithOAuth({                      │
│      provider: 'google',                                │
│      options: {                                         │
│        queryParams: {                                   │
│          code_challenge: <challenge>,                   │
│          code_challenge_method: 'S256'                  │
│        }                                                │
│      }                                                  │
│    })                                                   │
└──────┬──────────────────────────────────────────────────┘
       │
       ▼
┌─────────────────────────────────────────────────────────┐
│ 3. Supabase → Google: Redirigir a autorización         │
│    Usuario autoriza en Google                          │
└──────┬──────────────────────────────────────────────────┘
       │
       ▼
┌─────────────────────────────────────────────────────────┐
│ 4. Google → Supabase → Frontend: Callback con CODE     │
│    URL: /register?code=ABC123&provider=google          │
│    ⚠️ NO HAY TOKENS en la URL (seguro)                 │
└──────┬──────────────────────────────────────────────────┘
       │
       ▼
┌─────────────────────────────────────────────────────────┐
│ 5. Frontend: Intercambiar código por sesión            │
│    - Recuperar code_verifier de sessionStorage         │
│    - Llamar a supabase.auth.exchangeCodeForSession()   │
│    - Obtener session con access_token                  │
└──────┬──────────────────────────────────────────────────┘
       │
       ▼
┌─────────────────────────────────────────────────────────┐
│ 6. Frontend → Backend: Sincronizar perfil              │
│    POST /api/auth/oauth/sync                            │
│    Body: { accessToken: session.access_token }         │
└──────┬──────────────────────────────────────────────────┘
       │
       ▼
┌─────────────────────────────────────────────────────────┐
│ 7. Backend: Verificar token y crear/obtener perfil     │
│    - Verificar token con Supabase                      │
│    - Crear o recuperar perfil en PostgreSQL            │
│    - Establecer cookies HTTP-only                      │
│    - Devolver profileComplete status                   │
└──────┬──────────────────────────────────────────────────┘
       │
       ▼
┌─────────────────────────────────────────────────────────┐
│ 8. Frontend: Redirigir según estado del perfil         │
│    - Si profileComplete === true → Dashboard           │
│    - Si profileComplete === false → Completar Perfil   │
└─────────────────────────────────────────────────────────┘
```

---

## Configuración Inicial

### 1. Instalar Dependencias

```bash
npm install @supabase/supabase-js
```

### 2. Configurar Variables de Entorno

Crear archivo `.env.local`:

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://utqnfylgfzmfkcyfsuzh.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=tu_supabase_anon_key

# Backend API
NEXT_PUBLIC_BACKEND_URL=http://localhost:3200
```

### 3. Inicializar Cliente Supabase

Crear archivo `lib/supabase.ts`:

```typescript
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    flowType: 'pkce', // ⚠️ IMPORTANTE: Usar PKCE
    autoRefreshToken: true,
    detectSessionInUrl: true,
    persistSession: true,
  },
});
```

---

## Implementación Paso a Paso

### Paso 1: Crear Utilidades PKCE

Crear archivo `lib/pkce.ts`:

```typescript
/**
 * Genera un string aleatorio seguro para el code_verifier
 * Longitud: 43-128 caracteres (recomendado: 128)
 */
export function generateCodeVerifier(): string {
  const array = new Uint8Array(96); // 96 bytes → 128 chars base64url
  crypto.getRandomValues(array);
  return base64URLEncode(array);
}

/**
 * Genera el code_challenge a partir del code_verifier
 * Método: SHA256
 */
export async function generateCodeChallenge(
  codeVerifier: string
): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(codeVerifier);
  const hash = await crypto.subtle.digest('SHA-256', data);
  return base64URLEncode(new Uint8Array(hash));
}

/**
 * Codifica ArrayBuffer a Base64URL (sin padding)
 */
function base64URLEncode(buffer: Uint8Array): string {
  const base64 = btoa(String.fromCharCode(...buffer));
  return base64
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, ''); // Remover padding
}

/**
 * Guarda el code_verifier en sessionStorage de forma segura
 */
export function saveCodeVerifier(verifier: string): void {
  sessionStorage.setItem('pkce_code_verifier', verifier);
}

/**
 * Recupera y elimina el code_verifier de sessionStorage
 */
export function getAndRemoveCodeVerifier(): string | null {
  const verifier = sessionStorage.getItem('pkce_code_verifier');
  if (verifier) {
    sessionStorage.removeItem('pkce_code_verifier');
  }
  return verifier;
}
```

### Paso 2: Crear Hook de Autenticación

Crear archivo `hooks/useAuth.ts`:

```typescript
import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import {
  generateCodeVerifier,
  generateCodeChallenge,
  saveCodeVerifier,
  getAndRemoveCodeVerifier,
} from '@/lib/pkce';

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL;

export interface UserProfile {
  id: string;
  email: string;
  fullName: string | null;
  firstName: string | null;
  lastName: string | null;
  phoneNumber: string | null;
  department: string | null;
  documentType: string | null;
  documentNumber: string | null;
  status: string;
  registrationPlatform: string;
}

export interface SyncProfileResponse {
  message: string;
  profileExists: boolean;
  profileComplete: boolean;
  provider: string;
  profile: UserProfile;
  session: {
    userId: string;
    provider: string;
    expiresAt: string;
  };
}

export function useAuth() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /**
   * Inicia el flujo OAuth con Google usando PKCE
   */
  const loginWithGoogle = async () => {
    try {
      setLoading(true);
      setError(null);

      // 1. Generar PKCE parameters
      const codeVerifier = generateCodeVerifier();
      const codeChallenge = await generateCodeChallenge(codeVerifier);

      // 2. Guardar code_verifier en sessionStorage
      saveCodeVerifier(codeVerifier);

      // 3. Iniciar OAuth con Supabase
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/register`, // Página de callback
          queryParams: {
            code_challenge: codeChallenge,
            code_challenge_method: 'S256',
          },
        },
      });

      if (error) {
        throw new Error(error.message);
      }

      // Supabase redirigirá automáticamente a Google
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error desconocido';
      setError(message);
      console.error('Error en loginWithGoogle:', err);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Completa el flujo OAuth después del callback
   * Esta función debe llamarse en la página de callback
   */
  const handleOAuthCallback = async (
    code: string
  ): Promise<SyncProfileResponse | null> => {
    try {
      setLoading(true);
      setError(null);

      // 1. Recuperar code_verifier de sessionStorage
      const codeVerifier = getAndRemoveCodeVerifier();
      if (!codeVerifier) {
        throw new Error('Code verifier no encontrado. Inicia sesión nuevamente.');
      }

      // 2. Intercambiar código por sesión con Supabase
      const { data: sessionData, error: sessionError } =
        await supabase.auth.exchangeCodeForSession(code);

      if (sessionError || !sessionData.session) {
        throw new Error(
          sessionError?.message || 'Error al obtener sesión de Supabase'
        );
      }

      // 3. Sincronizar perfil con el backend
      const response = await fetch(`${BACKEND_URL}/api/auth/oauth/sync`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include', // ⚠️ IMPORTANTE: Incluir cookies
        body: JSON.stringify({
          accessToken: sessionData.session.access_token,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Error al sincronizar perfil');
      }

      const syncData: SyncProfileResponse = await response.json();
      return syncData;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error desconocido';
      setError(message);
      console.error('Error en handleOAuthCallback:', err);
      return null;
    } finally {
      setLoading(false);
    }
  };

  /**
   * Completa el perfil del usuario con datos adicionales
   */
  const completeProfile = async (profileData: {
    firstName?: string;
    lastName?: string;
    phoneNumber: string;
    department: string;
    documentType: string;
    documentNumber: string;
    acceptedPolicies: boolean;
    registrationPlatform?: string;
  }) => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch(
        `${BACKEND_URL}/api/auth/register/oauth/complete`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          credentials: 'include', // ⚠️ IMPORTANTE: Incluir cookies
          body: JSON.stringify(profileData),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Error al completar perfil');
      }

      return await response.json();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error desconocido';
      setError(message);
      console.error('Error en completeProfile:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return {
    loginWithGoogle,
    handleOAuthCallback,
    completeProfile,
    loading,
    error,
  };
}
```

### Paso 3: Crear Componente de Botón Login

Crear archivo `components/GoogleLoginButton.tsx`:

```typescript
'use client';

import { useAuth } from '@/hooks/useAuth';

export function GoogleLoginButton() {
  const { loginWithGoogle, loading, error } = useAuth();

  return (
    <div className="flex flex-col gap-2">
      <button
        onClick={loginWithGoogle}
        disabled={loading}
        className="flex items-center justify-center gap-3 px-6 py-3 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {loading ? (
          <span>Cargando...</span>
        ) : (
          <>
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              {/* Google Icon SVG */}
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            <span className="font-medium text-gray-700">
              Continuar con Google
            </span>
          </>
        )}
      </button>

      {error && (
        <p className="text-sm text-red-600 text-center">{error}</p>
      )}
    </div>
  );
}
```

### Paso 4: Crear Página de Callback OAuth

Crear archivo `app/register/page.tsx`:

```typescript
'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';

export default function RegisterPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { handleOAuthCallback } = useAuth();
  const [status, setStatus] = useState<'loading' | 'error' | 'success'>(
    'loading'
  );
  const [errorMessage, setErrorMessage] = useState<string>('');

  useEffect(() => {
    const processOAuthCallback = async () => {
      // 1. Verificar si hay un código de autorización
      const code = searchParams.get('code');
      const provider = searchParams.get('provider');
      const error = searchParams.get('error');
      const errorDescription = searchParams.get('error_description');

      // 2. Manejar errores del OAuth provider
      if (error) {
        setStatus('error');
        setErrorMessage(
          errorDescription || 'Error en la autenticación con Google'
        );
        return;
      }

      // 3. Si no hay código, mostrar la página de registro normal
      if (!code) {
        setStatus('success');
        return;
      }

      // 4. Procesar el código de autorización
      try {
        const result = await handleOAuthCallback(code);

        if (!result) {
          setStatus('error');
          setErrorMessage('Error al sincronizar perfil con el servidor');
          return;
        }

        // 5. Redirigir según el estado del perfil
        if (result.profileComplete) {
          // Perfil completo → Ir al dashboard
          router.push('/dashboard');
        } else {
          // Perfil incompleto → Ir a completar perfil
          router.push('/register/complete-profile');
        }
      } catch (err) {
        setStatus('error');
        setErrorMessage(
          err instanceof Error ? err.message : 'Error desconocido'
        );
      }
    };

    processOAuthCallback();
  }, [searchParams, handleOAuthCallback, router]);

  if (status === 'loading') {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Procesando autenticación...</p>
        </div>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="max-w-md p-6 bg-red-50 border border-red-200 rounded-lg">
          <h2 className="text-lg font-semibold text-red-800 mb-2">
            Error en la autenticación
          </h2>
          <p className="text-red-600 mb-4">{errorMessage}</p>
          <button
            onClick={() => router.push('/')}
            className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
          >
            Volver al inicio
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="max-w-md p-8 bg-white shadow-lg rounded-lg">
        <h1 className="text-2xl font-bold mb-6 text-center">Registro</h1>

        {/* Botón de Google Login */}
        <GoogleLoginButton />

        <div className="mt-6 text-center text-sm text-gray-500">
          <p>
            Al continuar, aceptas nuestros{' '}
            <a href="/terms" className="text-blue-600 hover:underline">
              Términos y Condiciones
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
```

### Paso 5: Crear Página de Completar Perfil

Crear archivo `app/register/complete-profile/page.tsx`:

```typescript
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';

const DEPARTMENTS = [
  'Santander',
  'Antioquia',
  'Cundinamarca',
  'Valle del Cauca',
  // ... otros departamentos
];

const DOCUMENT_TYPES = [
  { value: 'CC', label: 'Cédula de Ciudadanía' },
  { value: 'TI', label: 'Tarjeta de Identidad' },
  { value: 'CE', label: 'Cédula de Extranjería' },
  { value: 'PEP', label: 'Permiso Especial de Permanencia' },
  { value: 'NIT', label: 'NIT' },
  { value: 'PASAPORTE', label: 'Pasaporte' },
];

export default function CompleteProfilePage() {
  const router = useRouter();
  const { completeProfile, loading, error } = useAuth();

  const [formData, setFormData] = useState({
    phoneNumber: '',
    department: '',
    documentType: '',
    documentNumber: '',
    acceptedPolicies: false,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      await completeProfile({
        ...formData,
        registrationPlatform: 'web',
      });

      // Redirigir al dashboard después de completar
      router.push('/dashboard');
    } catch (err) {
      console.error('Error al completar perfil:', err);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50 p-4">
      <div className="max-w-md w-full p-8 bg-white shadow-lg rounded-lg">
        <h1 className="text-2xl font-bold mb-6 text-center">
          Completa tu perfil
        </h1>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Teléfono */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Teléfono *
            </label>
            <input
              type="tel"
              required
              value={formData.phoneNumber}
              onChange={(e) =>
                setFormData({ ...formData, phoneNumber: e.target.value })
              }
              placeholder="+573001234567"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          {/* Departamento */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Departamento *
            </label>
            <select
              required
              value={formData.department}
              onChange={(e) =>
                setFormData({ ...formData, department: e.target.value })
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">Selecciona un departamento</option>
              {DEPARTMENTS.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </div>

          {/* Tipo de Documento */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Tipo de Documento *
            </label>
            <select
              required
              value={formData.documentType}
              onChange={(e) =>
                setFormData({ ...formData, documentType: e.target.value })
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">Selecciona un tipo</option>
              {DOCUMENT_TYPES.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
          </div>

          {/* Número de Documento */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Número de Documento *
            </label>
            <input
              type="text"
              required
              value={formData.documentNumber}
              onChange={(e) =>
                setFormData({ ...formData, documentNumber: e.target.value })
              }
              placeholder="1234567890"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          {/* Aceptar Políticas */}
          <div className="flex items-start gap-2">
            <input
              type="checkbox"
              required
              checked={formData.acceptedPolicies}
              onChange={(e) =>
                setFormData({ ...formData, acceptedPolicies: e.target.checked })
              }
              className="mt-1"
            />
            <label className="text-sm text-gray-600">
              Acepto los{' '}
              <a href="/terms" className="text-blue-600 hover:underline">
                Términos y Condiciones
              </a>{' '}
              y la{' '}
              <a href="/privacy" className="text-blue-600 hover:underline">
                Política de Privacidad
              </a>
              *
            </label>
          </div>

          {/* Error Message */}
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-600">{error}</p>
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {loading ? 'Guardando...' : 'Completar Registro'}
          </button>
        </form>
      </div>
    </div>
  );
}
```

---

## Protección de Rutas

### Middleware de Autenticación

Crear archivo `middleware.ts`:

```typescript
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL;

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Rutas públicas que no requieren autenticación
  const publicPaths = ['/', '/register', '/login', '/terms', '/privacy'];
  if (publicPaths.includes(pathname)) {
    return NextResponse.next();
  }

  // Verificar autenticación con el backend
  try {
    const response = await fetch(`${BACKEND_URL}/api/auth/me`, {
      headers: {
        Cookie: request.headers.get('cookie') || '',
      },
      credentials: 'include',
    });

    if (!response.ok) {
      // No autenticado → Redirigir a login
      return NextResponse.redirect(new URL('/login', request.url));
    }

    const data = await response.json();

    // Verificar si el perfil está completo
    if (pathname !== '/register/complete-profile') {
      const profileComplete =
        data.profile.phoneNumber &&
        data.profile.department &&
        data.profile.documentType &&
        data.profile.documentNumber;

      if (!profileComplete) {
        // Perfil incompleto → Redirigir a completar perfil
        return NextResponse.redirect(
          new URL('/register/complete-profile', request.url)
        );
      }
    }

    return NextResponse.next();
  } catch (error) {
    console.error('Error en middleware de autenticación:', error);
    return NextResponse.redirect(new URL('/login', request.url));
  }
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
};
```

---

## Manejo de Errores

### Errores Comunes y Soluciones

| Error | Causa | Solución |
|-------|-------|----------|
| `Code verifier not found` | sessionStorage vacío o expirado | Reiniciar flujo OAuth |
| `Invalid JWT token format` | Token mal formado | Verificar formato del token |
| `Invalid or expired token` | Token expirado o inválido | Solicitar nuevo login |
| `Profile not complete` | Faltan datos requeridos | Redirigir a completar perfil |
| `PKCE validation failed` | code_challenge no coincide | Verificar implementación PKCE |

### Componente de Error

```typescript
export function ErrorAlert({ message }: { message: string }) {
  return (
    <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
      <div className="flex items-start gap-3">
        <svg
          className="w-5 h-5 text-red-600 mt-0.5"
          fill="currentColor"
          viewBox="0 0 20 20"
        >
          <path
            fillRule="evenodd"
            d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
            clipRule="evenodd"
          />
        </svg>
        <div>
          <h3 className="text-sm font-medium text-red-800">
            Error de autenticación
          </h3>
          <p className="text-sm text-red-600 mt-1">{message}</p>
        </div>
      </div>
    </div>
  );
}
```

---

## Resumen de Endpoints Backend

### 1. Sincronizar Perfil OAuth

**Endpoint:** `POST /api/auth/oauth/sync`

**Body:**
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Response (200):**
```json
{
  "message": "Profile synchronized successfully",
  "profileExists": false,
  "profileComplete": false,
  "provider": "google",
  "profile": {
    "id": "uuid",
    "email": "user@example.com",
    "fullName": "John Doe",
    "firstName": "John",
    "lastName": "Doe",
    "phoneNumber": null,
    "department": null,
    "documentType": null,
    "documentNumber": null,
    "status": "active",
    "registrationPlatform": "google"
  },
  "session": {
    "userId": "uuid",
    "provider": "google",
    "expiresAt": "2025-10-31T12:00:00.000Z"
  }
}
```

### 2. Completar Perfil OAuth

**Endpoint:** `POST /api/auth/register/oauth/complete`

**Headers:**
- `Cookie`: HTTP-only cookies con tokens

**Body:**
```json
{
  "phoneNumber": "+573001234567",
  "department": "Santander",
  "documentType": "CC",
  "documentNumber": "1234567890",
  "acceptedPolicies": true,
  "registrationPlatform": "web"
}
```

**Response (200):**
```json
{
  "message": "Profile completed successfully",
  "profile": {
    "id": "uuid",
    "email": "user@example.com",
    "fullName": "John Doe",
    "phoneNumber": "+573001234567",
    "department": "Santander",
    "documentType": "CC",
    "documentNumber": "1234567890",
    "status": "active"
  }
}
```

### 3. Protección de Rutas

**Endpoint:** `GET /api/auth/me`

**Headers:**
- `Cookie`: HTTP-only cookies con tokens

**Response (200):**
```json
{
  "session": {
    "userId": "uuid",
    "provider": "google",
    "expiresAt": "2025-10-31T12:00:00.000Z"
  },
  "profile": {
    "id": "uuid",
    "email": "user@example.com",
    "fullName": "John Doe",
    "phoneNumber": "+573001234567",
    "department": "Santander"
  }
}
```

---

## Checklist de Implementación

- [ ] Instalar `@supabase/supabase-js`
- [ ] Configurar variables de entorno
- [ ] Crear utilidades PKCE (`lib/pkce.ts`)
- [ ] Inicializar cliente Supabase con `flowType: 'pkce'`
- [ ] Crear hook `useAuth` con métodos OAuth
- [ ] Implementar componente `GoogleLoginButton`
- [ ] Crear página de callback (`/register`)
- [ ] Crear página de completar perfil (`/register/complete-profile`)
- [ ] Implementar middleware de protección de rutas
- [ ] Configurar manejo de errores
- [ ] Probar flujo completo end-to-end

---

## Notas de Seguridad

⚠️ **IMPORTANTE:**

1. **NUNCA** expongas `SUPABASE_SERVICE_ROLE_KEY` en el frontend
2. **SIEMPRE** usa `SUPABASE_ANON_KEY` en el cliente
3. **SIEMPRE** incluye `credentials: 'include'` en llamadas al backend
4. **NUNCA** almacenes tokens en localStorage (usa cookies HTTP-only)
5. **SIEMPRE** valida tokens en el backend antes de crear perfiles
6. **SIEMPRE** usa HTTPS en producción
7. **SIEMPRE** limpia sessionStorage después de usar code_verifier

---

## Soporte

Para más información, consulta:
- [Documentación de Supabase Auth](https://supabase.com/docs/guides/auth)
- [RFC 7636 - PKCE](https://datatracker.ietf.org/doc/html/rfc7636)
- [Postman Collection](../TOTAL-BACKEND.postman_collection.json)
