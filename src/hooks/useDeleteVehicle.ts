"use client";

import { useState, useCallback } from "react";
import { totalBackendFetcher } from "@/config/total_backend.adapter";
import { DeleteVehicleResponse } from "@/core/entities/vehicle.entity";
import { deleteVehicleUseCase } from "@/core/use-cases/vehicles/delete-vehicle.use-case";
import { useUserVehicles, useVehicles, useUserVehiclesWithDebts } from "@/hooks";
import { removeVehicleFromCache } from "@/utils/entitiesCache";

/**
 * Hook personalizado para eliminar un vehículo (soft delete).
 *
 * Este hook proporciona funcionalidad para:
 * - Eliminar un vehículo del usuario autenticado
 * - Actualizar automáticamente la lista de vehículos después de eliminar
 * - Manejar estados de carga y errores
 * - Gestionar el estado de la respuesta
 *
 * @public
 * @example
 * ```tsx
 * const {
 *   deleteVehicle,
 *   loading,
 *   error,
 *   response
 * } = useDeleteVehicle();
 *
 * const handleDelete = async () => {
 *   try {
 *     const result = await deleteVehicle("550e8400-e29b-41d4-a716-446655440000");
 *     console.log("Vehículo eliminado:", result.status.message);
 *   } catch (error) {
 *     console.error("Error:", error);
 *   }
 * };
 * ```
 */
export const useDeleteVehicle = () => {
  const [response, setResponse] = useState<DeleteVehicleResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { refetch: refetchUserVehicles } = useUserVehicles();
  const { remove: removeVehicleFromRedux } = useVehicles();
  const { removeVehicle: removeVehicleFromUserVehiclesWithDebts } = useUserVehiclesWithDebts();

  /**
   * Elimina un vehículo del usuario autenticado
   *
   * @param vehicleId - ID único del vehículo a eliminar (UUID)
   * @returns Promise que resuelve con la respuesta de eliminación
   * @throws Error si la petición falla
   */
  const deleteVehicle = useCallback(
    async (vehicleId: string): Promise<DeleteVehicleResponse> => {
      setLoading(true);
      setError(null);
      try {
        const result = await deleteVehicleUseCase(totalBackendFetcher, vehicleId);
        setResponse(result);

        // ✨ NUEVO: Actualizar cache removiendo el vehículo
        removeVehicleFromCache(vehicleId);

        // Actualizar Redux eliminando el vehículo localmente
        removeVehicleFromRedux(vehicleId);

        // ✨ NUEVO: Actualizar userVehiclesWithDebts eliminando el vehículo del estado local
        removeVehicleFromUserVehiclesWithDebts(vehicleId);

        // ✨ Ya no necesitamos recargar desde API, el cache, Redux y userVehiclesWithDebts están sincronizados
        // No se requiere refetchUserVehicles() porque ya actualizamos cache, Redux y userVehiclesWithDebts

        return result;
      } catch (e: any) {
        const errorMessage = e?.message ?? "Error al eliminar el vehículo";
        setError(errorMessage);
        throw e;
      } finally {
        setLoading(false);
      }
    },
    [removeVehicleFromRedux, removeVehicleFromUserVehiclesWithDebts, refetchUserVehicles]
  );

  return {
    deleteVehicle,
    loading,
    error,
    response,
  };
};

