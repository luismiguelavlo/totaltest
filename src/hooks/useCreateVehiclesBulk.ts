"use client";

import { useState, useCallback } from "react";
import { CreateVehiclesBulkResponse, CreateVehicleInput } from "@/core/entities/vehicle.entity";
import { createVehiclesBulkAction } from "@/actions/vehicles/create-vehicles-bulk.action";
import { logAuthError } from "@/utils/error-logger";

/**
 * Hook personalizado para crear múltiples vehículos en bulk.
 *
 * Este hook proporciona funcionalidad para:
 * - Crear múltiples vehículos en una sola petición
 * - Manejar estados de carga y errores
 * - Gestionar el estado de la respuesta
 *
 * @public
 * @example
 * ```tsx
 * const {
 *   createVehicles,
 *   loading,
 *   error,
 *   response
 * } = useCreateVehiclesBulk();
 *
 * const handleCreate = async () => {
 *   try {
 *     const result = await createVehicles([
 *       {
 *         plate: "ABC123",
 *         model: 2020,
 *         Brand_name: "Toyota",
 *         vehicleType: "car"
 *       }
 *     ]);
 *     console.log("Vehículos creados:", result.data.created);
 *   } catch (error) {
 *     console.error("Error:", error);
 *   }
 * };
 * ```
 */
export const useCreateVehiclesBulk = () => {
  const [response, setResponse] = useState<CreateVehiclesBulkResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /**
   * Crea múltiples vehículos en una sola petición
   *
   * @param vehicles - Array de vehículos a crear (mínimo 1, máximo 100)
   * @returns Promise que resuelve con la respuesta completa
   * @throws Error si la petición falla
   */
  const createVehicles = useCallback(
    async (vehicles: CreateVehicleInput[]): Promise<CreateVehiclesBulkResponse> => {
      setError(null);
      setLoading(true);

      try {
        const result = await createVehiclesBulkAction(vehicles);
        
        if (result.success && result.data) {
          setResponse(result.data);
          return result.data;
        } else {
          const errorMessage = result.error ?? "Error al crear los vehículos";
          setError(errorMessage);
          
          // Loggear error cuando result.success es false
          logAuthError(
            { message: errorMessage, statusCode: result.statusCode },
            {
              component: 'useCreateVehiclesBulk',
              action: 'createVehicles',
              endpoint: '/vehicles/bulk',
              method: 'POST',
              vehiclesCount: vehicles.length.toString(),
            }
          );
          
          throw new Error(errorMessage);
        }
      } catch (e: any) {
        const errorMessage = e?.message ?? "Error al crear los vehículos";
        console.error('[useCreateVehiclesBulk] ❌ Excepción capturada:', {
          error: e,
          errorMessage,
          errorType: e instanceof Error ? e.constructor.name : typeof e,
        });
        setError(errorMessage);
        
        // Loggear error en catch
        logAuthError(e, {
          component: 'useCreateVehiclesBulk',
          action: 'createVehicles',
          endpoint: '/vehicles/bulk',
          method: 'POST',
          vehiclesCount: vehicles.length.toString(),
        });
        
        throw e instanceof Error ? e : new Error(errorMessage);
      } finally {
        setLoading(false);
      }
    },
    []
  );

  return {
    createVehicles,
    loading,
    error,
    response,
  };
};

