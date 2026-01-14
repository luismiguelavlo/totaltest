/**
 * Hook para detectar si el dispositivo es desktop en el cliente
 * 
 * Proporciona detección precisa de desktop usando window.innerWidth
 * con manejo optimizado de resize events y persistencia en localStorage.
 * 
 * También setea una cookie `device-is-desktop` para que el middleware
 * pueda leerla en requests subsecuentes.
 * 
 * @module Hooks
 * @since 1.0.0
 */

import { useState, useEffect, useMemo } from 'react';
import { DESKTOP_BREAKPOINT, DESKTOP_COOKIE_NAME } from '@/config/routes.config';

/**
 * Claves para localStorage
 */
const DESKTOP_STORAGE_KEY = 'device-is-desktop';
const DESKTOP_STORAGE_TIMESTAMP = 'device-is-desktop-timestamp';

/**
 * TTL para el cache en localStorage (24 horas)
 */
const STORAGE_TTL = 24 * 60 * 60 * 1000; // 24 horas en milisegundos

/**
 * Duración de la cookie (24 horas en segundos)
 */
const COOKIE_MAX_AGE = 24 * 60 * 60; // 24 horas en segundos

/**
 * Setea la cookie device-is-desktop para que el middleware la lea
 * 
 * @param isDesktop - Valor booleano que indica si es desktop
 */
function setDesktopCookie(isDesktop: boolean): void {
  if (typeof document === 'undefined') return;

  // Setear cookie con max-age de 24 horas
  document.cookie = `${DESKTOP_COOKIE_NAME}=${isDesktop.toString()}; path=/; max-age=${COOKIE_MAX_AGE}; SameSite=Lax`;
}

/**
 * Lee el estado desktop desde localStorage
 * 
 * @returns Objeto con isDesktop y timestamp, o null si no existe o expiró
 */
function getDesktopFromStorage(): { isDesktop: boolean; timestamp: number } | null {
  if (typeof window === 'undefined') return null;

  try {
    const cachedDesktop = localStorage.getItem(DESKTOP_STORAGE_KEY);
    const cachedTimestamp = localStorage.getItem(DESKTOP_STORAGE_TIMESTAMP);

    if (!cachedDesktop || !cachedTimestamp) {
      return null;
    }

    const timestamp = parseInt(cachedTimestamp, 10);
    const now = Date.now();

    // Verificar si el cache es válido (no expirado)
    if (isNaN(timestamp) || (now - timestamp) >= STORAGE_TTL) {
      // Cache expirado, limpiar
      localStorage.removeItem(DESKTOP_STORAGE_KEY);
      localStorage.removeItem(DESKTOP_STORAGE_TIMESTAMP);
      return null;
    }

    return {
      isDesktop: cachedDesktop === 'true',
      timestamp,
    };
  } catch {
    // Si hay error leyendo localStorage, retornar null
    return null;
  }
}

/**
 * Guarda el estado desktop en localStorage
 * 
 * @param isDesktop - Valor booleano que indica si es desktop
 */
function saveDesktopToStorage(isDesktop: boolean): void {
  if (typeof window === 'undefined') return;

  try {
    const timestamp = Date.now();
    localStorage.setItem(DESKTOP_STORAGE_KEY, isDesktop.toString());
    localStorage.setItem(DESKTOP_STORAGE_TIMESTAMP, timestamp.toString());
  } catch {
    // Si hay error escribiendo localStorage, ignorar silenciosamente
    // (puede ocurrir en modo incógnito o con storage deshabilitado)
  }
}

/**
 * Hook para detectar si el viewport es desktop
 * 
 * Detecta cambios en el tamaño de ventana y determina si es desktop
 * basándose en el breakpoint configurado. Persiste el resultado en
 * localStorage con TTL de 24 horas y setea una cookie para el middleware.
 * 
 * @returns Objeto con `isDesktop` (boolean) y `windowWidth` (number | null)
 * 
 * @example
 * ```typescript
 * const { isDesktop, windowWidth } = useDesktopDetection();
 * 
 * if (isDesktop) {
 *   // Mostrar UI para desktop
 * }
 * ```
 */
export function useDesktopDetection() {
  const [windowWidth, setWindowWidth] = useState<number | null>(null);
  const [isDesktop, setIsDesktop] = useState<boolean | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // 1. Intentar cargar desde localStorage (cache)
    const cached = getDesktopFromStorage();
    if (cached) {
      // Usar cache válido
      setIsDesktop(cached.isDesktop);
      setDesktopCookie(cached.isDesktop);
      // Aún así actualizar windowWidth para precisión
      setWindowWidth(window.innerWidth);
    } else {
      // No hay cache válido, detectar inicialmente
      const initialWidth = window.innerWidth;
      const initialIsDesktop = initialWidth >= DESKTOP_BREAKPOINT;
      
      setWindowWidth(initialWidth);
      setIsDesktop(initialIsDesktop);
      
      // Guardar en localStorage y setear cookie
      saveDesktopToStorage(initialIsDesktop);
      setDesktopCookie(initialIsDesktop);
    }

    let resizeTimeout: NodeJS.Timeout | null = null;
    let previousWidth = window.innerWidth;

    const updateWindowWidth = () => {
      const width = window.innerWidth;
      const desktop = width >= DESKTOP_BREAKPOINT;
      
      // Solo actualizar si hay un cambio significativo (>50px)
      // Esto reduce re-renders innecesarios
      if (Math.abs(width - previousWidth) > 50 || previousWidth === window.innerWidth) {
        previousWidth = width;
        setWindowWidth(width);
        setIsDesktop(desktop);
        
        // Actualizar localStorage y cookie cuando cambia
        saveDesktopToStorage(desktop);
        setDesktopCookie(desktop);
      }
    };

    // Función con debounce para evitar demasiados eventos
    const handleResize = () => {
      if (resizeTimeout) {
        clearTimeout(resizeTimeout);
      }
      resizeTimeout = setTimeout(() => {
        updateWindowWidth();
      }, 200); // Debounce de 200ms
    };

    // Escuchar cambios de tamaño con debounce
    window.addEventListener('resize', handleResize, { passive: true });

    return () => {
      if (resizeTimeout) {
        clearTimeout(resizeTimeout);
      }
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  // Memoizar detección de desktop basado en windowWidth e isDesktop
  const finalIsDesktop = useMemo(() => {
    if (typeof window === 'undefined') return false;
    
    // Si ya tenemos isDesktop del estado, usarlo
    if (isDesktop !== null) {
      return isDesktop;
    }
    
    // Fallback: calcular desde windowWidth
    const width = windowWidth ?? window.innerWidth;
    return width >= DESKTOP_BREAKPOINT;
  }, [windowWidth, isDesktop]);

  return {
    isDesktop: finalIsDesktop,
    windowWidth: windowWidth ?? (typeof window !== 'undefined' ? window.innerWidth : null),
  };
}

