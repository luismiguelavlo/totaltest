'use client';

import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useDispatch, useSelector } from 'react-redux';
import { RootState, AppDispatch } from '@/store/store';
import { setHasShownVehiclesDialog } from '@/store/registration/registrationSlice';
import { useVehiclesByDocument, useCreateVehiclesBulk, useLocation, useUserVehicles } from '@/hooks';
import { useToast } from '@/contexts/ToastProvider';
import {
  findLocationIdsByDaneCodes,
  getUniqueDepartmentCodes,
  findDepartmentIdByDaneCode,
} from '@/helpers/vehicle-location.helper';
import { getMunicipalitiesAction } from '@/actions/location/get-municipalities.action';
import { Municipality, Department } from '@/core/entities/location.entity';
import { VehicleByDocument } from '@/core/entities/vehicle.entity';
import { mapVehicleByDocumentToCreateInput } from '@/infraestructure/mappers/vehicles-bulk.mappers';

interface UseVehiclesRegistrationProps {
  /** Departamentos pre-cargados desde el servidor */
  initialDepartments?: Department[];
  /** Si el usuario está en modo invitado */
  isGuestMode: boolean;
  /** Si el estado de autenticación está cargando */
  isLoading: boolean;
  /** Navegar a la sección de vehículos (sin depender de query params) */
  onNavigateToVehiclesSection?: () => void;
  /** Navegar a la sección de vehículos y abrir el sheet de creación */
  onNavigateToVehiclesSectionAndOpenCreate?: () => void;
}

interface UseVehiclesRegistrationReturn {
  /** Vehículos encontrados por documento */
  vehicles: ReturnType<typeof useVehiclesByDocument>['vehicles'];
  /** Si se está cargando la información de vehículos */
  loadingVehicles: boolean;
  /** Si se están creando vehículos */
  creatingVehicles: boolean;
  /** Si se debe mostrar el dialog de vehículos */
  showVehiclesDialog: boolean;
  /** Handler para confirmar vehículos */
  handleConfirmVehicles: (filteredVehicles?: VehicleByDocument[]) => Promise<void>;
  /** Handler para confirmar y añadir otros */
  handleConfirmAndAddOthers: (filteredVehicles?: VehicleByDocument[]) => Promise<void>;
  /** Handler para cancelar el dialog */
  handleCancelVehicles: () => void;
}

/**
 * Hook para gestionar el flujo de registro de vehículos post-registro.
 * Extrae la lógica de carga de vehículos por documento y creación en bulk.
 */
export const useVehiclesRegistration = ({
  initialDepartments = [],
  isGuestMode,
  isLoading,
  onNavigateToVehiclesSection,
  onNavigateToVehiclesSectionAndOpenCreate,
}: UseVehiclesRegistrationProps): UseVehiclesRegistrationReturn => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const toast = useToast();
  const dispatch = useDispatch<AppDispatch>();

  // Estados locales
  const [showVehiclesDialog, setShowVehiclesDialog] = useState(false);
  const [shouldShowVehiclesDialog, setShouldShowVehiclesDialog] = useState(false);

  // Refs para evitar múltiples ejecuciones
  const hasProcessedRef = useRef(false);
  const isProcessingRef = useRef(false);
  const processedDocumentNumberRef = useRef<string | null>(null);

  // Redux state
  const hasShownVehiclesDialog = useSelector((state: RootState) => state.registration.hasShownVehiclesDialog);

  // Hooks externos
  const { vehicles, loading: loadingVehicles, fetchVehicles } = useVehiclesByDocument();
  const { createVehicles, loading: creatingVehicles } = useCreateVehiclesBulk();
  const { departments } = useLocation({ initialDepartments });
  const { refetch: refetchUserVehicles } = useUserVehicles();

  // Memorizar valores de la URL
  const fromRegister = useMemo(() => searchParams.get('from') === 'register', [searchParams]);
  const documentNumberFromUrl = useMemo(() => searchParams.get('documentNumber'), [searchParams]);

  /**
   * Mapea vehículos con IDs reales de departamentos y municipios
   */
  const mapVehiclesWithLocationIds = useCallback(
    async (vehiclesToMap: VehicleByDocument[]) => {
      if (!vehiclesToMap || vehiclesToMap.length === 0) {
        return [];
      }

      const uniqueDepartmentCodes = getUniqueDepartmentCodes(vehiclesToMap);
      const municipalitiesByDepartmentId = new Map<number, Municipality[]>();

      for (const departmentCode of uniqueDepartmentCodes) {
        const departmentId = findDepartmentIdByDaneCode(departmentCode, departments);

        if (departmentId) {
          try {
            const result = await getMunicipalitiesAction(departmentId);
            if (result.success && result.data) {
              municipalitiesByDepartmentId.set(departmentId, result.data);
            }
          } catch {
            // Continuar con otros departamentos
          }
        }
      }

      return vehiclesToMap.map((vehicle) => {
        const departmentId = findDepartmentIdByDaneCode(vehicle.departmentCode, departments);
        const municipalities = departmentId ? municipalitiesByDepartmentId.get(departmentId) ?? [] : [];

        const { departmentId: foundDepartmentId, municipalityId } = findLocationIdsByDaneCodes(
          vehicle,
          departments,
          municipalities
        );

        const baseInput = mapVehicleByDocumentToCreateInput(vehicle);

        return {
          ...baseInput,
          departmentId: foundDepartmentId,
          municipalityId,
        };
      });
    },
    [departments]
  );

  // Efecto para cargar vehículos después del registro
  useEffect(() => {
    if (!fromRegister) return;
    if (hasProcessedRef.current && processedDocumentNumberRef.current === documentNumberFromUrl) return;
    if (isProcessingRef.current) return;
    if (hasShownVehiclesDialog) return;
    if (!documentNumberFromUrl || isGuestMode || isLoading) return;

    isProcessingRef.current = true;
    hasProcessedRef.current = true;
    processedDocumentNumberRef.current = documentNumberFromUrl;
    setShouldShowVehiclesDialog(true);

    fetchVehicles({
      cliente: 1,
      documento: documentNumberFromUrl,
    })
      .then((result) => {
        const newSearchParams = new URLSearchParams(searchParams.toString());
        newSearchParams.delete('from');
        newSearchParams.delete('documentNumber');
        const newQuery = newSearchParams.toString();
        router.replace(newQuery ? `/general?${newQuery}` : '/general', { scroll: false });

        if (result.vehiculos.length === 0) {
          setShouldShowVehiclesDialog(false);
          dispatch(setHasShownVehiclesDialog(true));
        }
      })
      .catch(() => {
        setShouldShowVehiclesDialog(false);
        dispatch(setHasShownVehiclesDialog(true));
      })
      .finally(() => {
        isProcessingRef.current = false;
      });
  }, [
    fromRegister,
    documentNumberFromUrl,
    hasShownVehiclesDialog,
    isGuestMode,
    isLoading,
    router,
    fetchVehicles,
    dispatch,
    searchParams,
  ]);

  // Efecto para mostrar el dialog cuando los vehículos se cargan
  useEffect(() => {
    if (
      shouldShowVehiclesDialog &&
      vehicles &&
      vehicles.vehiculos.length > 0 &&
      !showVehiclesDialog &&
      !loadingVehicles
    ) {
      setShowVehiclesDialog(true);
      setShouldShowVehiclesDialog(false);
    }
  }, [vehicles, showVehiclesDialog, loadingVehicles, shouldShowVehiclesDialog]);

  const handleConfirmVehicles = useCallback(
    async (filteredVehicles: VehicleByDocument[] = vehicles?.vehiculos ?? []) => {
      if (!filteredVehicles || filteredVehicles.length === 0) {
        toast.show({
          severity: 'warn',
          summary: 'Sin vehículos',
          detail: 'No hay vehículos para añadir.',
          life: 4000,
        });
        return;
      }

      try {
        const vehiclesToCreate = await mapVehiclesWithLocationIds(filteredVehicles);
        const result = await createVehicles(vehiclesToCreate);

        setShowVehiclesDialog(false);
        await refetchUserVehicles();

        const { clearPaymentCalendarCache } = await import('@/utils/entitiesCache');
        clearPaymentCalendarCache();

        toast.show({
          severity: 'success',
          summary: 'Vehículos añadidos',
          detail: `Se han añadido ${result.data.created} vehículo(s) correctamente.`,
          life: 4000,
        });

        // Navegar a la sección de vehículos (sin depender de query params)
        if (onNavigateToVehiclesSection) {
          onNavigateToVehiclesSection();
        } else {
          router.push(`/general?section=vehicles`);
        }
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'No se pudieron añadir los vehículos.';
        toast.show({
          severity: 'error',
          summary: 'Error al añadir vehículos',
          detail: message,
          life: 5000,
        });
      }
    },
    [
      vehicles,
      mapVehiclesWithLocationIds,
      createVehicles,
      refetchUserVehicles,
      toast,
      router,
      onNavigateToVehiclesSection,
    ]
  );

  const handleConfirmAndAddOthers = useCallback(
    async (filteredVehicles: VehicleByDocument[] = vehicles?.vehiculos ?? []) => {
      if (!filteredVehicles || filteredVehicles.length === 0) {
        toast.show({
          severity: 'warn',
          summary: 'Sin vehículos',
          detail: 'No hay vehículos para añadir.',
          life: 4000,
        });
        return;
      }

      try {
        const vehiclesToCreate = await mapVehiclesWithLocationIds(filteredVehicles);
        const result = await createVehicles(vehiclesToCreate);

        setShowVehiclesDialog(false);
        await refetchUserVehicles();

        const { clearPaymentCalendarCache } = await import('@/utils/entitiesCache');
        clearPaymentCalendarCache();

        toast.show({
          severity: 'success',
          summary: 'Vehículos añadidos',
          detail: `Se han añadido ${result.data.created} vehículo(s). Puedes añadir más vehículos ahora.`,
          life: 4000,
        });

        if (onNavigateToVehiclesSectionAndOpenCreate) {
          onNavigateToVehiclesSectionAndOpenCreate();
        } else {
          router.push(`/general?section=vehicles&modal=create-vehicle`);
        }
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'No se pudieron añadir los vehículos.';
        toast.show({
          severity: 'error',
          summary: 'Error al añadir vehículos',
          detail: message,
          life: 5000,
        });
      }
    },
    [
      vehicles,
      mapVehiclesWithLocationIds,
      createVehicles,
      refetchUserVehicles,
      toast,
      router,
      onNavigateToVehiclesSectionAndOpenCreate,
    ]
  );

  const handleCancelVehicles = useCallback(() => {
    setShowVehiclesDialog(false);
  }, []);

  return {
    vehicles,
    loadingVehicles,
    creatingVehicles,
    showVehiclesDialog,
    handleConfirmVehicles,
    handleConfirmAndAddOthers,
    handleCancelVehicles,
  };
};
