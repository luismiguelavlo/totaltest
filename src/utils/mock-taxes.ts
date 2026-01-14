/**
 * Utilidad para generar datos mock de impuestos
 * 
 * Genera datos de ejemplo para simular consultas de impuestos.
 * 
 * @module Utils
 * @deprecated Será reemplazado por llamada a API real
 */

import type { TaxesResult } from "@/types/ai-chat.types";

/**
 * Genera datos mock de impuestos vehiculares
 * 
 * @param placa - Placa del vehículo
 * @returns Datos mock de impuestos
 */
export const generateMockTaxes = (placa: string): TaxesResult => {
  return {
    placa,
    departamentales: [
      {
        id: "dep-2024",
        nombre: "Imp. Departamental 2024",
        periodo: "2024",
        montoFmt: "$ 480.000",
        fechaLimiteFmt: "30/06/2025",
        seleccionado: true,
      },
      {
        id: "dep-2023",
        nombre: "Imp. Departamental 2023",
        periodo: "2023",
        montoFmt: "$ 450.000",
        seleccionado: false,
      },
    ],
    departamentalesSeleccionadas: [
      {
        id: "dep-2024",
        nombre: "Imp. Departamental 2024",
        periodo: "2024",
        montoFmt: "$ 480.000",
        fechaLimiteFmt: "30/06/2025",
        seleccionado: true,
      },
    ],
    municipales: [
      {
        id: "mun-2024",
        nombre: "Tránsito Municipal 2024",
        periodo: "2024",
        montoFmt: "$ 160.000",
      },
      {
        id: "mun-2023",
        nombre: "Tránsito Municipal 2023",
        periodo: "2023",
        montoFmt: "$ 120.000",
      },
    ],
    municipalesIncluidas: true,
    totales: {
      departamental: 480000,
      municipal: 280000,
      general: 760000,
      departamentalFmt: "$ 480.000",
      municipalFmt: "$ 280.000",
      generalFmt: "$ 760.000",
    },
  };
};

