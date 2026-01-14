import { useState, useCallback } from "react";
import { totalBackendFetcher } from "@/config/total_backend.adapter";
import { addTechnicalInspectionExpirationUseCase } from "@/core/use-cases/vehicles/add-technical-inspection-expiration.use-case";
import { AddTechnicalInspectionExpirationInput } from "@/core/entities/vehicle.entity";

/**
 * Hook para agregar fecha de expiración de Tecnicomecánica a un vehículo
 *
 * @returns Objeto con función para agregar Tecnicomecánica y estados de loading/error
 *
 * @example
 * ```tsx
 * const { addTechnicalInspectionExpiration, loading, error } = useAddTechnicalInspectionExpiration();
 *
 * const handleAddTechnicalInspection = async () => {
 *   try {
 *     const result = await addTechnicalInspectionExpiration({
 *       plate: "ABC123",
 *       date: "31-12-2025"
 *     });
 *     console.log("Tecnicomecánica agregada:", result.data.vehicle);
 *   } catch (err) {
 *     console.error("Error:", err);
 *   }
 * };
 * ```
 */
export const useAddTechnicalInspectionExpiration = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const addTechnicalInspectionExpiration = useCallback(
    async (input: AddTechnicalInspectionExpirationInput) => {
      setLoading(true);
      setError(null);
      try {
        const result = await addTechnicalInspectionExpirationUseCase(totalBackendFetcher, input);
        return result;
      } catch (err) {
        const error = err instanceof Error ? err : new Error(String(err));
        setError(error);
        throw error;
      } finally {
        setLoading(false);
      }
    },
    []
  );

  return {
    addTechnicalInspectionExpiration,
    loading,
    error,
  };
};

