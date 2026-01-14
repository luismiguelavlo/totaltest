import { useState, useCallback } from "react";
import { totalBackendFetcher } from "@/config/total_backend.adapter";
import { addSoatExpirationUseCase } from "@/core/use-cases/vehicles/add-soat-expiration.use-case";
import { AddSoatExpirationInput } from "@/core/entities/vehicle.entity";

/**
 * Hook para agregar fecha de expiración de SOAT a un vehículo
 *
 * @returns Objeto con función para agregar SOAT y estados de loading/error
 *
 * @example
 * ```tsx
 * const { addSoatExpiration, loading, error } = useAddSoatExpiration();
 *
 * const handleAddSoat = async () => {
 *   try {
 *     const result = await addSoatExpiration({
 *       plate: "ABC123",
 *       date: "31-12-2025"
 *     });
 *     console.log("SOAT agregado:", result.data.vehicle);
 *   } catch (err) {
 *     console.error("Error:", err);
 *   }
 * };
 * ```
 */
export const useAddSoatExpiration = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const addSoatExpiration = useCallback(
    async (input: AddSoatExpirationInput) => {
      setLoading(true);
      setError(null);
      try {
        const result = await addSoatExpirationUseCase(totalBackendFetcher, input);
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
    addSoatExpiration,
    loading,
    error,
  };
};

