/**
 * Custom Hook para manejar múltiples widgets de impuestos vehiculares
 * 
 * Este hook encapsula la lógica para gestionar múltiples widgets de impuestos
 * simultáneamente, cada uno con su propio estado independiente.
 * 
 * @module Hooks
 * @since 1.0.0
 */

import { useState, useCallback, useRef, useEffect } from "react";
import type { TaxesWidgetProps, TaxesResult, TaxesItem } from "@/types/ai-chat.types";
import { generateMockTaxes } from "@/utils/mock-taxes";
import { calculateDepartamentalTotal, getMunicipalTotalIncluded, getMunicipalTotalExcluded, calculateGeneralTotal } from "@/utils/taxes-calculations";
import { formatCurrency } from "@/utils/currency";
import { TAXES_LOOKUP_DELAY } from "@/app/lib/constants/ai-chat";
import { sendChatMessageAction } from "@/actions/ai-chat/chat/send-chat-message.action";
import { aiTokenManager } from "@/utils/ai-token-manager";

/**
 * Estado de un widget individual
 */
interface WidgetState {
  mode: TaxesWidgetProps["mode"];
  statusText?: string;
  logoUrl?: string;
  resultado?: TaxesResult;
  taxData?: Record<string, unknown> | null; // Almacenar taxData original del chat
}

/**
 * Opciones para configurar el hook de widgets de impuestos
 */
interface UseTaxesWidgetsOptions {
  /**
   * ID del chat actual (opcional)
   */
  chatId?: string | null;
  /**
   * Perfil del usuario (opcional)
   */
  userProfile?: {
    user_id: string;
    username: string;
  } | null;
}

/**
 * Hook para manejar múltiples widgets de impuestos
 * 
 * Proporciona funciones para gestionar el estado de múltiples widgets
 * de impuestos, cada uno identificado por un ID único.
 * 
 * Si se proporcionan `chatId` y `userProfile`, el hook enviará
 * la placa al Server Action en lugar de usar datos mock.
 * 
 * @param options - Opciones opcionales para configurar el hook
 * @returns Objeto con funciones para gestionar widgets
 * 
 * @example
 * ```typescript
 * const widgets = useTaxesWidgets({
 *   chatId: "chat-123",
 *   userProfile: { user_id: "user-123", username: "testuser" }
 * });
 * 
 * // Consultar impuestos para un widget específico
 * await widgets.handleLookup("taxes-123", "ABC123");
 * 
 * // Toggle de selección
 * widgets.handleToggleDep("taxes-123", "dep-2024");
 * 
 * // Obtener estado de un widget
 * const state = widgets.getWidgetState("taxes-123");
 * ```
 */
export const useTaxesWidgets = (options?: UseTaxesWidgetsOptions) => {
  const [widgetStates, setWidgetStates] = useState<Record<string, WidgetState>>({});
  const taxesLookupTimeoutRef = useRef<Record<string, NodeJS.Timeout>>({});
  
  // Usar ref para mantener las opciones actualizadas sin causar re-renders
  const optionsRef = useRef(options);
  useEffect(() => {
    optionsRef.current = options;
  }, [options]);

  // Cleanup de timers al desmontar
  useEffect(() => {
    return () => {
      Object.values(taxesLookupTimeoutRef.current).forEach((timeout) => {
        if (timeout) {
          clearTimeout(timeout);
        }
      });
    };
  }, []);

  /**
   * Obtiene el estado de un widget específico
   */
  const getWidgetState = useCallback((widgetId: string): Partial<TaxesWidgetProps> => {
    return widgetStates[widgetId] ?? {
      mode: "input",
      statusText: "Ingresa tu placa para consultar.",
      logoUrl: "/imgs/logosolo.svg",
    };
  }, [widgetStates]);

  /**
   * Inicializa un widget con estado inicial
   */
  const initializeWidget = useCallback((widgetId: string) => {
    setWidgetStates((prev) => {
      if (prev[widgetId]) return prev;
      return {
        ...prev,
        [widgetId]: {
          mode: "input",
          statusText: "Ingresa tu placa para consultar.",
          logoUrl: "/imgs/logosolo.svg",
        },
      };
    });
  }, []);

  /**
   * Mapea taxData del chat a TaxesResult
   * 
   * Estructura esperada de taxData:
   * {
   *   informacionMunicipal?: Array<{
   *     placa: string;
   *     municipio: string;
   *     vigencia: number;
   *     numeLiqui: number;
   *     codiFactu: string;
   *     totalTransito: number;
   *     totalConsorcio: number;
   *     sistemaTransito: number;
   *     observacion: string;
   *   }>;
   *   informacionDepartamental?: Array<{...}>;
   * }
   */
  const mapTaxDataToResult = useCallback((taxData: Record<string, unknown> | null, placa: string): TaxesResult => {
    // Si taxData es null, retornar resultado vacío (no hay vigencias)
    if (!taxData || typeof taxData !== "object") {
      return {
        placa: placa.toUpperCase(),
        departamentales: [],
        departamentalesSeleccionadas: [],
        municipales: [],
        municipalesIncluidas: false,
        totales: {
          departamental: 0,
          municipal: 0,
          general: 0,
          departamentalFmt: formatCurrency(0),
          municipalFmt: formatCurrency(0),
          generalFmt: formatCurrency(0),
        },
      };
    }

    try {
      // Mapear información municipal
      const informacionMunicipal = Array.isArray(taxData.informacionMunicipal) 
        ? taxData.informacionMunicipal 
        : [];
      
      // Convertir información municipal a TaxesItem[]
      const municipales: TaxesItem[] = informacionMunicipal.map((item: any, index: number) => {
        const total = (item.totalTransito ?? 0) + (item.totalConsorcio ?? 0) + (item.sistemaTransito ?? 0);
        return {
          id: `mun-${item.vigencia ?? index}`,
          nombre: `Tránsito Municipal ${item.municipio ?? ''} ${item.vigencia ?? ''}`,
          periodo: String(item.vigencia ?? ''),
          montoFmt: formatCurrency(total),
        };
      });

      // Calcular totales directamente desde los valores numéricos originales
      const totalMunicipal = informacionMunicipal.reduce((sum: number, item: any) => {
        const itemTotal = (item.totalTransito ?? 0) + (item.totalConsorcio ?? 0) + (item.sistemaTransito ?? 0);
        return sum + itemTotal;
      }, 0);

      return {
        placa: placa.toUpperCase(),
        departamentales: [], // Vacío por ahora
        departamentalesSeleccionadas: [], // Vacío por ahora
        municipales,
        municipalesIncluidas: true, // Por defecto incluidos
        totales: {
          departamental: 0, // Sin departamentales por ahora
          municipal: totalMunicipal,
          general: totalMunicipal, // Solo municipales
          departamentalFmt: formatCurrency(0),
          municipalFmt: formatCurrency(totalMunicipal),
          generalFmt: formatCurrency(totalMunicipal),
        },
      };
    } catch (error: unknown) {
      // Loggear error y usar datos mock como fallback
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      console.warn('[useTaxesWidgets] Error parsing taxes, using mock data:', errorMessage);
      return generateMockTaxes(placa);
    }
  }, []);

  /**
   * Maneja la consulta de impuestos para una placa
   * 
   * Si se proporcionaron opciones (chatId, userProfile), envía la placa
   * al Server Action. Si no, usa datos mock.
   */
  const handleLookup = useCallback(async (widgetId: string, placa: string) => {
    setWidgetStates((prev) => ({
      ...prev,
      [widgetId]: {
        ...prev[widgetId],
        mode: "loading",
      },
    }));

    // Limpiar timeout anterior si existe
    if (taxesLookupTimeoutRef.current[widgetId]) {
      clearTimeout(taxesLookupTimeoutRef.current[widgetId]);
      delete taxesLookupTimeoutRef.current[widgetId];
    }

    try {
      // Usar ref para obtener las opciones más recientes
      const currentOptions = optionsRef.current;
      
      // Obtener token del cliente
      const token = aiTokenManager.getToken();
      
      // Si se proporcionaron opciones mínimas y hay token, enviar placa al Server Action
      // Nota: userProfile es opcional; si no está disponible, se envía null en userId/userName.
      if (currentOptions?.chatId && token) {
        const result = await sendChatMessageAction(
          {
            message: placa,
            chatId: currentOptions.chatId ?? null,
            userId: currentOptions.userProfile?.user_id ?? null,
            userName: currentOptions.userProfile?.username ?? null,
          },
          token
        );

        if (!result.success || !result.data) {
          throw new Error(result.error ?? "Error al consultar la placa");
        }

        // Extraer taxData de la respuesta si está disponible
        const taxData = result.data.taxData ?? null;
        
        // Mapear taxData a TaxesResult (retornará resultado vacío si taxData es null)
        const resultado = mapTaxDataToResult(taxData, placa);

        setWidgetStates((prev) => {
          return {
            ...prev,
            [widgetId]: {
              ...prev[widgetId],
              mode: "results",
              resultado,
              taxData, // Almacenar taxData original para usar en checkout
            },
          };
        });
      } else {
        // Usar datos mock si no se proporcionaron opciones o no hay token
        taxesLookupTimeoutRef.current[widgetId] = setTimeout(() => {
          const resultado = generateMockTaxes(placa);
          setWidgetStates((prev) => ({
            ...prev,
            [widgetId]: {
              ...prev[widgetId],
              mode: "results",
              resultado,
            },
          }));
          delete taxesLookupTimeoutRef.current[widgetId];
        }, TAXES_LOOKUP_DELAY);
      }
    } catch (error) {
      setWidgetStates((prev) => ({
        ...prev,
        [widgetId]: {
          ...prev[widgetId],
          mode: "error",
          error: {
            message: error instanceof Error ? error.message : "Error al consultar la placa. Por favor, intenta de nuevo.",
          },
          statusText: "Error al consultar la placa. Por favor, intenta de nuevo.",
        },
      }));
    }
  }, [mapTaxDataToResult]);

  /**
   * Maneja el toggle de selección de un impuesto departamental
   */
  const handleToggleDep = useCallback((widgetId: string, itemId: string) => {
    setWidgetStates((prev) => {
      const current = prev[widgetId];
      if (!current?.resultado) return prev;

      const updatedDepartamentales = current.resultado.departamentales.map((item) =>
        item.id === itemId ? { ...item, seleccionado: !item.seleccionado } : item
      );

      const departamentalesSeleccionadas = updatedDepartamentales.filter(
        (item) => item.seleccionado
      );

      const totalDepartamental = calculateDepartamentalTotal(updatedDepartamentales);
      const municipalesIncluidasFlag = current.resultado.municipalesIncluidas ?? true;
      const totalMunicipal = municipalesIncluidasFlag 
        ? getMunicipalTotalIncluded(current.resultado.totales.municipal)
        : getMunicipalTotalExcluded();
      const totalGeneral = calculateGeneralTotal(totalDepartamental, totalMunicipal);

      const resultado: TaxesResult = {
        ...current.resultado,
        departamentales: updatedDepartamentales,
        departamentalesSeleccionadas,
        totales: {
          ...current.resultado.totales,
          departamental: totalDepartamental,
          general: totalGeneral,
          departamentalFmt: formatCurrency(totalDepartamental),
          generalFmt: formatCurrency(totalGeneral),
        },
      };

      return {
        ...prev,
        [widgetId]: {
          ...current,
          resultado,
        },
      };
    });
  }, []);

  /**
   * Maneja el toggle de inclusión de impuestos municipales
   */
  const handleToggleMunicipales = useCallback((widgetId: string) => {
    setWidgetStates((prev) => {
      const current = prev[widgetId];
      if (!current?.resultado) return prev;

      const municipalesIncluidas = !(current.resultado.municipalesIncluidas ?? true);
      const totalMunicipal = municipalesIncluidas 
        ? getMunicipalTotalIncluded(current.resultado.totales.municipal)
        : getMunicipalTotalExcluded();
      const totalGeneral = calculateGeneralTotal(
        current.resultado.totales.departamental,
        totalMunicipal
      );

      const resultado: TaxesResult = {
        ...current.resultado,
        municipalesIncluidas,
        totales: {
          ...current.resultado.totales,
          general: totalGeneral,
          generalFmt: formatCurrency(totalGeneral),
        },
      };

      return {
        ...prev,
        [widgetId]: {
          ...current,
          resultado,
        },
      };
    });
  }, []);

  /**
   * Resetea un widget a su estado inicial
   */
  const handleReset = useCallback((widgetId: string) => {
    setWidgetStates((prev) => ({
      ...prev,
      [widgetId]: {
        mode: "input",
        statusText: "Ingresa tu placa para consultar.",
        logoUrl: "/imgs/logosolo.svg",
      },
    }));
  }, []);

  /**
   * Actualiza un widget directamente con taxData sin hacer consulta
   * Útil cuando la respuesta del asistente ya contiene taxData
   */
  const updateWidgetWithTaxData = useCallback((widgetId: string, taxData: Record<string, unknown> | null, placa: string) => {
    // Mapear taxData a TaxesResult (retornará resultado vacío si taxData es null)
    const resultado = mapTaxDataToResult(taxData, placa);
    
    setWidgetStates((prev) => {
      return {
        ...prev,
        [widgetId]: {
          ...prev[widgetId],
          mode: "results" as const,
          resultado,
          taxData, // Almacenar taxData original para usar en checkout
        },
      };
    });
  }, [mapTaxDataToResult]);

  return {
    getWidgetState,
    initializeWidget,
    handleLookup,
    handleToggleDep,
    handleToggleMunicipales,
    handleReset,
    updateWidgetWithTaxData,
    // Exponer widgetStates para que el componente pueda reaccionar a cambios
    widgetStates,
  };
};

