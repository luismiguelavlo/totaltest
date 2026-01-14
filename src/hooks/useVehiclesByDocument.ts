"use client";

import { useState, useCallback, useTransition } from "react";
import { VehiclesByDocumentResponse } from "@/core/entities/vehicle.entity";
import { getVehiclesByDocumentAction } from "@/actions/vehicles/get-vehicles-by-document.action";
import { GetVehiclesByDocumentInput } from "@/core/use-cases/vehicles/get-vehicles-by-document.use-case";

/**
 * Hook personalizado para obtener vehículos asociados a un documento.
 *
 * Este hook proporciona funcionalidad para:
 * - Cargar vehículos asociados a un documento desde la API IUVA
 * - Manejar estados de carga y errores
 * - Gestionar el estado de los vehículos obtenidos
 *
 * @public
 * @example
 * ```tsx
 * const {
 *   vehicles,
 *   loading,
 *   error,
 *   fetchVehicles
 * } = useVehiclesByDocument();
 *
 * const handleFetch = async () => {
 *   try {
 *     await fetchVehicles({
 *       cliente: 1,
 *       documento: "91041043"
 *     });
 *   } catch (error) {
 *     console.error("Error:", error);
 *   }
 * };
 * ```
 */
export const useVehiclesByDocument = () => {
  const [vehicles, setVehicles] = useState<VehiclesByDocumentResponse | null>(null);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  /**
   * Obtiene los vehículos asociados a un documento
   *
   * @param input - Parámetros de entrada (cliente y documento)
   * @returns Promise que resuelve con la respuesta completa
   * @throws Error si la petición falla
   */
  const fetchVehicles = useCallback(async (input: GetVehiclesByDocumentInput) => {
    setError(null);
    return new Promise<VehiclesByDocumentResponse>((resolve, reject) => {
      startTransition(async () => {
        try {
          const result = await getVehiclesByDocumentAction(input);
          
          if (result.success && result.data) {
            setVehicles(result.data);
            resolve(result.data);
          } else {
            const errorMessage = result.error ?? 'Error al cargar los vehículos asociados';
            setError(errorMessage);
            reject(new Error(errorMessage));
          }
        } catch (e: any) {
          const errorMessage = e?.message ?? 'Error al cargar los vehículos asociados';
          setError(errorMessage);
          reject(e instanceof Error ? e : new Error(errorMessage));
        }
      });
    });
  }, [startTransition]);

  return {
    vehicles,
    loading: isPending,
    error,
    fetchVehicles,
  };
};

