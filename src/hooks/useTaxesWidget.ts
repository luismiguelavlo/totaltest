/**
 * Custom Hook para el widget de impuestos vehiculares
 * 
 * Este hook encapsula la lógica de estado y operaciones del widget de impuestos,
 * incluyendo consultas, cálculos de totales y manejo de selecciones.
 * 
 * @module Hooks
 * @since 1.0.0
 */

import { useState, useCallback, useRef, useEffect } from "react";
import type { TaxesWidgetProps, TaxesResult } from "@/types/ai-chat.types";
import { calculateDepartamentalTotal, getMunicipalTotalIncluded, getMunicipalTotalExcluded, calculateGeneralTotal } from "@/utils/taxes-calculations";
import { formatCurrency } from "@/utils/currency";
import { TAXES_LOOKUP_DELAY } from "@/app/lib/constants/ai-chat";

// Función mock para generar impuestos (será reemplazada por el use case real)
const generateMockTaxesUseCase = (placa: string): TaxesResult => {
  // Implementación mock básica
  return {
    placa,
    departamentales: [],
    municipales: [],
    totales: {
      departamental: 0,
      municipal: 0,
      general: 0,
      departamentalFmt: formatCurrency(0),
      municipalFmt: formatCurrency(0),
      generalFmt: formatCurrency(0),
    },
    municipalesIncluidas: true,
  };
};

/**
 * Hook para manejar el estado y lógica de un widget de impuestos
 * 
 * Proporciona:
 * - Estado del widget (mode, resultado, etc.)
 * - Funciones para consultar impuestos
 * - Funciones para toggle de selecciones
 * - Cálculos automáticos de totales
 * 
 * @param widgetId - ID único del widget
 * @returns Objeto con estado y funciones del widget
 * 
 * @example
 * ```typescript
 * const widget = useTaxesWidget("taxes-123");
 * 
 * // Consultar impuestos
 * await widget.handleLookup("ABC123");
 * 
 * // Toggle de selección
 * widget.handleToggleDep("dep-2024");
 * ```
 */
export const useTaxesWidget = (widgetId: string) => {
  const [widgetState, setWidgetState] = useState<Partial<TaxesWidgetProps>>({
    mode: "input",
    statusText: "Ingresa tu placa para consultar.",
    logoUrl: "/imgs/logosolo.svg",
  });
  const taxesLookupTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Cleanup de timers al desmontar
  useEffect(() => {
    return () => {
      if (taxesLookupTimeoutRef.current) {
        clearTimeout(taxesLookupTimeoutRef.current);
      }
    };
  }, []);

  /**
   * Maneja la consulta de impuestos para una placa
   */
  const handleLookup = useCallback((placa: string) => {
    setWidgetState((prev) => ({
      ...prev,
      mode: "loading",
    }));

    // Limpiar timeout anterior si existe
    if (taxesLookupTimeoutRef.current) {
      clearTimeout(taxesLookupTimeoutRef.current);
    }

    // Simular consulta con delay
    taxesLookupTimeoutRef.current = setTimeout(() => {
      const resultado = generateMockTaxesUseCase(placa);
      setWidgetState((prev) => ({
        ...prev,
        mode: "results",
        resultado,
      }));
      taxesLookupTimeoutRef.current = null;
    }, TAXES_LOOKUP_DELAY);
  }, []);

  /**
   * Maneja el toggle de selección de un impuesto departamental
   */
  const handleToggleDep = useCallback((itemId: string) => {
    setWidgetState((prev) => {
      const current = prev.resultado;
      if (!current) return prev;

      const updatedDepartamentales = current.departamentales.map((item) =>
        item.id === itemId ? { ...item, seleccionado: !item.seleccionado } : item
      );

      const departamentalesSeleccionadas = updatedDepartamentales.filter(
        (item) => item.seleccionado
      );

      const resultado: TaxesResult = {
        ...current,
        departamentales: updatedDepartamentales,
        departamentalesSeleccionadas,
      };

      // Recalcular totales usando utilidades
      const totalDepartamental = calculateDepartamentalTotal(updatedDepartamentales);
      const municipalesIncluidasFlag = current.municipalesIncluidas ?? true;
      const totalMunicipal = municipalesIncluidasFlag 
        ? getMunicipalTotalIncluded(current.totales.municipal)
        : getMunicipalTotalExcluded();
      const totalGeneral = calculateGeneralTotal(totalDepartamental, totalMunicipal);

      return {
        ...prev,
        resultado: {
          ...resultado,
          totales: {
            ...current.totales,
            departamental: totalDepartamental,
            general: totalGeneral,
            departamentalFmt: formatCurrency(totalDepartamental),
            generalFmt: formatCurrency(totalGeneral),
          },
        },
      };
    });
  }, []);

  /**
   * Maneja el toggle de inclusión de impuestos municipales
   */
  const handleToggleMunicipales = useCallback(() => {
    setWidgetState((prev) => {
      const current = prev.resultado;
      if (!current) return prev;

      const municipalesIncluidas = !(current.municipalesIncluidas ?? true);
      const resultado: TaxesResult = {
        ...current,
        municipalesIncluidas,
      };

      // Recalcular totales
      const totalMunicipal = municipalesIncluidas 
        ? getMunicipalTotalIncluded(current.totales.municipal)
        : getMunicipalTotalExcluded();
      const totalGeneral = calculateGeneralTotal(
        current.totales.departamental,
        totalMunicipal
      );

      return {
        ...prev,
        resultado: {
          ...resultado,
          totales: {
            ...current.totales,
            general: totalGeneral,
            generalFmt: formatCurrency(totalGeneral),
          },
        },
      };
    });
  }, []);

  /**
   * Resetea el widget a su estado inicial
   */
  const handleReset = useCallback(() => {
    setWidgetState({
      mode: "input",
      statusText: "Ingresa tu placa para consultar.",
      logoUrl: "/imgs/logosolo.svg",
    });
  }, []);

  return {
    widgetState,
    handleLookup,
    handleToggleDep,
    handleToggleMunicipales,
    handleReset,
  };
};

