/**
 * Hook personalizado para setInterval con cleanup automático
 * 
 * Evita memory leaks y problemas de rendimiento al asegurar
 * que el intervalo se limpie correctamente cuando el componente se desmonta
 * o cuando cambian las dependencias.
 * 
 * @module Hooks
 */

import { useEffect, useRef } from 'react';

/**
 * Hook para ejecutar una función periódicamente
 * 
 * @param callback - Función a ejecutar en cada intervalo
 * @param delay - Delay en milisegundos. Si es null, el intervalo se pausa
 * 
 * @example
 * ```typescript
 * useInterval(() => {
 *   console.log('Ejecutando cada segundo');
 * }, 1000);
 * 
 * // Pausar intervalo
 * useInterval(() => {
 *   console.log('Pausado');
 * }, null);
 * ```
 */
export const useInterval = (callback: () => void, delay: number | null): void => {
  const savedCallback = useRef(callback);

  // Actualizar callback ref cuando cambia
  useEffect(() => {
    savedCallback.current = callback;
  }, [callback]);

  // Configurar y limpiar intervalo
  useEffect(() => {
    // Si delay es null, no configurar intervalo
    if (delay === null) {
      return;
    }

    const id = setInterval(() => {
      savedCallback.current();
    }, delay);

    // Cleanup: limpiar intervalo cuando el componente se desmonta o delay cambia
    return () => {
      clearInterval(id);
    };
  }, [delay]);
};

