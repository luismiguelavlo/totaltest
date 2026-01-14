'use client';

import { useState, useCallback } from 'react';
import { CreateVehicleInput } from '@/core/entities/vehicle.entity';
import { useEntityPersistence } from './useEntityPersistence';
import { useCreateVehiclesBulk } from './useCreateVehiclesBulk';
import { useUserVehicles } from './useUserVehicles';
import { useToast } from '@/contexts/ToastProvider';
import { logger } from '@/utils/logger';

/**
 * Props para el hook useVehicleHandler
 */
interface UseVehicleHandlerProps {
  mode: 'create' | 'edit';
  origin: 'vehicle-payments' | 'default';
  initialVehicle?: any;
  selectedIdx: number | null;
  icons: string[] | any[];
  onConfirm?: () => void;
  setValue: (name: string, value: any, options?: any) => void;
  getLocationNamesFromVehicleInput: (
    vehicleInput: CreateVehicleInput | undefined,
    pendingDeptName?: string,
    pendingMunName?: string
  ) => {
    departmentName: string;
    municipalityName: string;
  };
  onPendingDataChange?: (data: { departmentName?: string; municipalityName?: string }) => void;
}

/**
 * Retorno del hook useVehicleHandler
 */
interface UseVehicleHandlerReturn {
  pendingVehicleInputs: CreateVehicleInput[] | null;
  ownerDocumentSuffix: string;
  pendingDepartmentName: string;
  pendingMunicipalityName: string;
  loadingBulk: boolean;
  setPendingVehicleInputs: React.Dispatch<React.SetStateAction<CreateVehicleInput[] | null>>;
  setOwnerDocumentSuffix: React.Dispatch<React.SetStateAction<string>>;
  setPendingDepartmentName: React.Dispatch<React.SetStateAction<string>>;
  setPendingMunicipalityName: React.Dispatch<React.SetStateAction<string>>;
  handleVehicleError: (error: unknown) => void;
  handleVehiclePersistenceWithoutGarage: (values: any, shouldSaveToGarage: boolean) => void;
  createVehiclesAndUpdateCache: () => Promise<void>;
  handleVehicleCreation: (values: any, shouldSaveToGarage: boolean) => Promise<void>;
  clearVehicleCreationState: () => void;
}

/**
 * Hook para manejar la lógica específica de vehículos
 *
 * Encapsula toda la lógica relacionada con vehículos incluyendo:
 * - Manejo de errores de vehículos
 * - Persistencia sin guardar en garage
 * - Creación de vehículos y actualización de caché
 * - Lógica de creación completa
 *
 * @param props - Propiedades del hook
 * @returns Objeto con estados y funciones para manejar vehículos
 *
 * @example
 * ```tsx
 * const vehicleHandler = useVehicleHandler({
 *   mode,
 *   origin,
 *   initialVehicle,
 *   selectedIdx,
 *   icons,
 *   onConfirm,
 *   setValue,
 *   getLocationNamesFromVehicleInput
 * });
 *
 * await vehicleHandler.handleVehicleCreation(values, shouldSaveToGarage);
 * ```
 */
export const useVehicleHandler = ({
  mode,
  origin,
  initialVehicle,
  selectedIdx,
  icons,
  onConfirm,
  setValue,
  getLocationNamesFromVehicleInput,
  onPendingDataChange,
}: UseVehicleHandlerProps): UseVehicleHandlerReturn => {
  const { persistVehicle } = useEntityPersistence();
  const { createVehicles, loading: loadingBulk } = useCreateVehiclesBulk();
  const { refetch: refetchUserVehicles } = useUserVehicles();
  const toast = useToast();

  const [pendingVehicleInputs, setPendingVehicleInputs] = useState<CreateVehicleInput[] | null>(null);
  const [ownerDocumentSuffix, setOwnerDocumentSuffix] = useState<string>('***');
  const [pendingDepartmentName, setPendingDepartmentName] = useState<string>('');
  const [pendingMunicipalityName, setPendingMunicipalityName] = useState<string>('');

  // Helper: Manejar error de vehículo
  const handleVehicleError = useCallback(
    (error: unknown, setShowNoMatchesDialog?: (show: boolean) => void) => {
      const errorMessage = error instanceof Error ? error.message : '';
      const isNotFoundError =
        errorMessage.includes('No se encontró información') ||
        errorMessage.includes('No se encontró información detallada');

      if (isNotFoundError && setShowNoMatchesDialog) {
        setShowNoMatchesDialog(true);
        return;
      }

      toast.show({
        severity: 'error',
        summary: 'Error al consultar información',
        detail: errorMessage ?? 'No fue posible obtener la información del vehículo. Por favor intenta nuevamente.',
        life: 5000,
      });
    },
    [toast]
  );

  // Helper: Manejar persistencia de vehículo sin guardar en garage
  const handleVehiclePersistenceWithoutGarage = useCallback(
    (values: any, shouldSaveToGarage: boolean): void => {
      const vehicleInput = pendingVehicleInputs?.[0];
      const { departmentName, municipalityName } = getLocationNamesFromVehicleInput(
        vehicleInput,
        pendingDepartmentName,
        pendingMunicipalityName
      );

      persistVehicle({
        values: { ...values, department: departmentName, municipality: municipalityName },
        selectedIdx,
        icons: icons as string[],
        mode,
        initialVehicle,
        origin,
        shouldSaveToGarage,
        onConfirm,
      });
    },
    [
      pendingVehicleInputs,
      getLocationNamesFromVehicleInput,
      persistVehicle,
      selectedIdx,
      icons,
      mode,
      initialVehicle,
      origin,
      onConfirm,
    ]
  );

  // Helper: Limpiar estado después de crear vehículo
  const clearVehicleCreationState = useCallback((): void => {
    setPendingVehicleInputs(null);
    setOwnerDocumentSuffix('***');
    setPendingDepartmentName('');
    setPendingMunicipalityName('');
  }, []);

  // Helper: Crear vehículos y actualizar cache
  const createVehiclesAndUpdateCache = useCallback(async (): Promise<void> => {
    if (!pendingVehicleInputs || pendingVehicleInputs.length === 0) {
      throw new Error('No hay información del vehículo disponible. Por favor intenta nuevamente.');
    }

    await createVehicles(pendingVehicleInputs);

    // ✨ El cache se actualizará automáticamente cuando refetchUserVehicles() se ejecute
    // porque useUserVehicles ahora guarda en cache después de cada llamada
    await refetchUserVehicles();

    // ✨ Invalidar cache de payment-calendar porque se agregó un nuevo vehículo
    const { clearPaymentCalendarCache } = await import('@/utils/entitiesCache');
    clearPaymentCalendarCache();

    // Limpiar los datos guardados después de crear exitosamente
    clearVehicleCreationState();
  }, [pendingVehicleInputs, createVehicles, refetchUserVehicles, clearVehicleCreationState]);

  const handleVehicleCreation = useCallback(
    async (values: any, shouldSaveToGarage: boolean): Promise<void> => {
      const normalizedPlate = (values?.plate ?? '').toString().trim().toUpperCase();
      if (!normalizedPlate) {
        throw new Error('Ingresa una placa válida');
      }

      // Asegurar que el formulario quede sincronizado
      setValue('plate', normalizedPlate, { shouldDirty: false });

      if (mode === 'edit') {
        persistVehicle({
          values,
          selectedIdx,
          icons: icons as string[],
          mode,
          initialVehicle,
          origin,
          shouldSaveToGarage,
          onConfirm,
        });
        return;
      }

      // En vehicle-payments podemos no persistir si el usuario decide no guardarlo
      if (origin === 'vehicle-payments' && !shouldSaveToGarage) {
        handleVehiclePersistenceWithoutGarage(values, shouldSaveToGarage);
        return;
      }

      try {
        await createVehiclesAndUpdateCache();
      } catch (error) {
        // Re-lanzar el error para que sea manejado por el llamador
        logger.error('Error al crear vehículo', error, {
          component: 'useVehicleHandler',
          action: 'handleVehicleCreation',
        });
        throw error;
      }
    },
    [
      setValue,
      mode,
      persistVehicle,
      selectedIdx,
      icons,
      initialVehicle,
      origin,
      onConfirm,
      handleVehiclePersistenceWithoutGarage,
      createVehiclesAndUpdateCache,
    ]
  );

  return {
    pendingVehicleInputs,
    ownerDocumentSuffix,
    pendingDepartmentName,
    pendingMunicipalityName,
    loadingBulk,
    setPendingVehicleInputs,
    setOwnerDocumentSuffix,
    setPendingDepartmentName,
    setPendingMunicipalityName,
    handleVehicleError,
    handleVehiclePersistenceWithoutGarage,
    createVehiclesAndUpdateCache,
    handleVehicleCreation,
    clearVehicleCreationState,
  };
};
