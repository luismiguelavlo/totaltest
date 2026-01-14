"use client";

import { useCallback } from "react";
import { AddEntityType, SheetMode } from "@/types/entityTypes";

/**
 * Props para el hook useEntitySubmission
 */
interface UseEntitySubmissionProps {
  type: AddEntityType;
  mode: SheetMode;
  initialProperty?: any;
  getValues: () => any;
  handleVehicleCreation: (values: any, shouldSaveToGarage: boolean) => Promise<void>;
  handlePropertyPersistence: (values: any, shouldSaveToGarage: boolean) => void;
  createNewProperty: (values: any) => Promise<void>;
  updateExistingProperty: (values: any) => Promise<void>;
}

/**
 * Retorno del hook useEntitySubmission
 */
interface UseEntitySubmissionReturn {
  commitEntity: () => Promise<void>;
}

/**
 * Hook para manejar la lógica de envío unificada de entidades
 * 
 * Encapsula la lógica de commit unificado que decide qué hacer
 * según el tipo de entidad (vehículo o propiedad) y el modo (create o edit).
 * 
 * @param props - Propiedades del hook
 * @returns Objeto con función de commit
 * 
 * @example
 * ```tsx
 * const submission = useEntitySubmission({
 *   type,
 *   mode,
 *   initialProperty,
 *   getValues,
 *   handleVehicleCreation,
 *   handlePropertyPersistence,
 *   createNewProperty,
 *   updateExistingProperty
 * });
 * 
 * await submission.commitEntity();
 * ```
 */
export const useEntitySubmission = ({
  type,
  mode,
  initialProperty,
  getValues,
  handleVehicleCreation,
  handlePropertyPersistence,
  createNewProperty,
  updateExistingProperty,
}: UseEntitySubmissionProps): UseEntitySubmissionReturn => {
  // Helper: Commit entity (vehículo o propiedad)
  const commitEntity = useCallback(async () => {
    const values: any = getValues();
    const shouldSaveToGarage = !!values.saveToGarage;

    if (type === "vehicle") {
      await handleVehicleCreation(values, shouldSaveToGarage);
      return;
    }

    handlePropertyPersistence(values, shouldSaveToGarage);

    if (mode === "create") {
      await createNewProperty(values);
    } else if (mode === "edit" && initialProperty?.id) {
      await updateExistingProperty(values);
    }
  }, [
    getValues,
    type,
    mode,
    initialProperty,
    handleVehicleCreation,
    handlePropertyPersistence,
    createNewProperty,
    updateExistingProperty,
  ]);

  return {
    commitEntity,
  };
};

