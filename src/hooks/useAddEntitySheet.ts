'use client';

import { useState, useCallback, useMemo, useEffect } from 'react';
import { AddEntityType, SheetMode, AddEntitySheetProps } from '@/types/entityTypes';
import { VehicleData, PropertyData } from '@/types/validity.types';
import { Department, Municipality } from '@/core/entities/location.entity';
import { CreateVehicleInput } from '@/core/entities/vehicle.entity';
import { useLocation } from './useLocation';
import { useEntityForm } from './useEntityForm';
import { useEntityDialogs } from './useEntityDialogs';
import { useEntityIconSelector } from './useEntityIconSelector';
import { useLocationResolver, LocationInfo } from './useLocationResolver';
import { useEntityCache } from './useEntityCache';
import { useVehicleInfoProcessor } from './useVehicleInfoProcessor';
import { useVehicleHandler } from './useVehicleHandler';
import { usePropertyHandler } from './usePropertyHandler';
import { useEntitySubmission } from './useEntitySubmission';
import { useVehicleInputHandlers } from './useVehicleInputHandlers';
import { useDeleteVehicle } from './useDeleteVehicle';
import { useVehicles } from './useVehicles';
import { useUserVehiclesWithDebts } from './useUserVehiclesWithDebts';
import { useImmovables } from './useImmovables';
import { usePropertyIcons } from './usePropertyIcons';
import { useEntityPersistence } from './useEntityPersistence';
import { useToast } from '@/contexts/ToastProvider';
import { getDepartmentNameById } from '@/helpers/vehiclePayments.utils';

/**
 * Props para el hook useAddEntitySheet
 */
interface UseAddEntitySheetProps extends Omit<AddEntitySheetProps, 'visible'> {
  onHide: () => void;
  departments: Department[];
  municipalities: Municipality[];
}

/**
 * Retorno del hook useAddEntitySheet
 */
interface UseAddEntitySheetReturn {
  // Form
  form: ReturnType<typeof useEntityForm>;
  // Dialogs
  dialogs: ReturnType<typeof useEntityDialogs>;
  // Icon Selector
  iconSelector: ReturnType<typeof useEntityIconSelector>;
  // Location Resolver
  locationResolver: ReturnType<typeof useLocationResolver>;
  // Cache
  cache: ReturnType<typeof useEntityCache>;
  // Vehicle Processor
  vehicleProcessor: ReturnType<typeof useVehicleInfoProcessor>;
  // Vehicle Handler
  vehicleHandler: ReturnType<typeof useVehicleHandler>;
  // Property Handler
  propertyHandler: ReturnType<typeof usePropertyHandler>;
  // Submission
  submission: ReturnType<typeof useEntitySubmission>;
  // Other handlers
  handlePlateInput: (e: React.FormEvent<HTMLInputElement>) => void;
  handleVehicleSubmit: () => Promise<void>;
  handlePropertySubmit: () => Promise<void>;
  handleSubmitOpenConfirm: (data?: any, event?: any) => void;
  handleDeleteVehicle: () => Promise<void>;
  handleDeleteProperty: () => Promise<void>;
  handleConfirmDelete: () => Promise<void>;
  handleDialogShow: () => void;
  // States
  isSubmitting: boolean;
  isDeleting: boolean;
  deletingVehicle: boolean;
  // Helpers
  findDepartmentByName: (departmentName: string) => Department | null;
  setSelectedDepartment: (departmentId: number) => void;
  preselectPropertyDepartment: () => void;
  resetDialogState: () => void;
  resetSelectionsForCreate: () => void;
  initializeSelections: () => void;
  // Computed values
  finalConfirmLabel: string;
  subtitle: string;
  documentTypes: Array<{ label: string; value: string }>;
  vehicleMunicipalities: Array<{ label: string; value: string }>;
  KNOWN_VEHICLE_MUNICIPALITIES: Set<string>;
  // Location options (from internal useLocation hook)
  departmentOptions: Array<{ label: string; value: number; code: string }>;
  municipalityOptions: Array<{ label: string; value: number; code: string; departmentId: number }>;
  loadingDepartments: boolean;
  loadingMunicipalities: boolean;
  selectDepartment: (departmentId: number | null) => void;
}

/**
 * Hook principal que orquesta todos los hooks especializados para AddEntitySheet
 *
 * Este hook combina toda la lógica de negocio del componente AddEntitySheet,
 * dejando el componente como presentacional puro.
 *
 * @param props - Propiedades del hook (extendidas de AddEntitySheetProps)
 * @returns Objeto con todos los hooks, handlers y estados necesarios
 *
 * @example
 * ```tsx
 * const sheet = useAddEntitySheet({
 *   type,
 *   mode,
 *   initialVehicle,
 *   initialProperty,
 *   origin,
 *   onToggleChange,
 *   onPropertyCreated,
 *   onPropertyUpdated,
 *   onPropertyDeleted,
 *   onLoadingChange,
 *   departments,
 *   municipalities
 * });
 *
 * <form onSubmit={sheet.handleSubmitOpenConfirm}>
 *   ...
 * </form>
 * ```
 */
export const useAddEntitySheet = (props: UseAddEntitySheetProps): UseAddEntitySheetReturn => {
  const {
    type,
    mode,
    initialVehicle,
    initialProperty,
    origin,
    onToggleChange,
    onPropertyCreated,
    onPropertyUpdated,
    onPropertyDeleted,
    onLoadingChange,
    confirmLabel,
    cancelLabel,
    onConfirm,
    onHide,
    departments,
    municipalities: propsMunicipalities,
  } = props;

  const toast = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Computed values
  const defaultConfirmLabel = type === 'vehicle' ? 'Añadir vehículo' : 'Añadir propiedad';
  const finalConfirmLabel = confirmLabel ?? defaultConfirmLabel;
  const subtitle =
    type === 'vehicle'
      ? 'Ingresa los datos del vehículo'
      : 'Seleccione un icono, he ingrese los detalles de la propiedad';

  const documentTypes = useMemo(
    () => [
      { label: 'C.C.', value: 'cc' },
      { label: 'C.E.', value: 'ce' },
      { label: 'NIT', value: 'nit' },
    ],
    []
  );

  const vehicleMunicipalities = useMemo(
    () => [
      { label: 'Bucaramanga', value: 'Bucaramanga' },
      { label: 'Girón', value: 'Girón' },
      { label: 'Floridablanca', value: 'Floridablanca' },
      { label: 'Barrancabermeja', value: 'Barrancabermeja' },
    ],
    []
  );

  const KNOWN_VEHICLE_MUNICIPALITIES = useMemo(
    () => new Set(['Bucaramanga', 'Girón', 'Floridablanca', 'Barrancabermeja']),
    []
  );

  // Location hook
  const {
    departmentOptions,
    municipalityOptions: locationMunicipalityOptions,
    selectedDepartmentId,
    selectDepartment,
    loadingDepartments,
    loadingMunicipalities,
    municipalities: locationMunicipalities,
  } = useLocation();

  // Usar municipalities de props si están disponibles, sino usar los de useLocation
  const municipalities = propsMunicipalities.length > 0 ? propsMunicipalities : locationMunicipalities;

  // ✨ FASE 2: Location Resolver
  const locationResolver = useLocationResolver({
    departments,
    knownVehicleMunicipalities: KNOWN_VEHICLE_MUNICIPALITIES,
  });

  // ✨ FASE 2: Cache
  const cache = useEntityCache({
    getDepartmentByIdOrName: locationResolver.getDepartmentByIdOrName,
  });

  // ✨ FASE 1: Form
  // Usar locationMunicipalities (del hook interno) en lugar de props.municipalities
  // porque los municipios se cargan dinámicamente cuando se selecciona un departamento
  const form = useEntityForm({
    type,
    mode: mode ?? 'create',
    initialVehicle,
    initialProperty,
    selectedDepartmentId,
    selectDepartment,
    municipalities: locationMunicipalities, // ✅ Usar los municipios del hook interno
  });

  // ✨ FASE 1: Dialogs
  const dialogs = useEntityDialogs();

  // ✨ FASE 1: Icon Selector
  const iconSelector = useEntityIconSelector({
    type,
    mode: mode ?? 'create',
    initialProperty,
  });

  // Helper: Obtener nombres de departamento y municipio desde vehicleInput
  const getLocationNamesFromVehicleInput = useCallback(
    (
      vehicleInput: CreateVehicleInput | undefined,
      pendingDeptName?: string,
      pendingMunName?: string
    ): { departmentName: string; municipalityName: string } => {
      let departmentName = vehicleInput?.departmentId
        ? getDepartmentNameById(vehicleInput.departmentId, departments) ?? ''
        : pendingDeptName ?? '';

      let municipalityName = vehicleInput?.municipalityId
        ? locationResolver.getMunicipalityName(vehicleInput.municipalityId, locationResolver.municipalitiesMap)
        : pendingMunName ?? '';

      if (!departmentName && vehicleInput?.departmentId) {
        departmentName = getDepartmentNameById(vehicleInput.departmentId, departments) ?? '';
      }

      if (!municipalityName && vehicleInput?.municipalityId) {
        municipalityName = locationResolver.getMunicipalityName(
          vehicleInput.municipalityId,
          locationResolver.municipalitiesMap
        );
      }

      return { departmentName, municipalityName };
    },
    [departments, locationResolver]
  );

  // ✨ FASE 3: Vehicle Handler
  const vehicleHandler = useVehicleHandler({
    mode: mode ?? 'create',
    origin: origin ?? 'default',
    initialVehicle,
    selectedIdx: iconSelector.selectedIdx,
    icons: iconSelector.icons as string[],
    onConfirm: onConfirm ? () => onConfirm(undefined as any, false) : undefined,
    setValue: form.setValue,
    getLocationNamesFromVehicleInput,
  });

  // ✨ FASE 2: Vehicle Processor
  const vehicleProcessor = useVehicleInfoProcessor({
    departments,
    locationResolver,
    cache,
    onPendingDataChange: (data) => {
      if (data.departmentName) vehicleHandler.setPendingDepartmentName(data.departmentName);
      if (data.municipalityName) vehicleHandler.setPendingMunicipalityName(data.municipalityName);
    },
  });

  // ✨ FASE 3: Property Handler
  const propertyHandler = usePropertyHandler({
    mode: mode ?? 'create',
    origin: origin ?? 'default',
    initialProperty,
    selectedIdx: iconSelector.selectedIdx,
    icons: iconSelector.icons as any[],
    departments,
    municipalities,
    getSelectedImmovableType: iconSelector.getSelectedImmovableType,
    onConfirm: onConfirm ? () => onConfirm(undefined as any, false) : undefined,
    onPropertyUpdated,
  });

  // ✨ FASE 3: Submission
  const submission = useEntitySubmission({
    type,
    mode: mode ?? 'create',
    initialProperty,
    getValues: form.getValues,
    handleVehicleCreation: vehicleHandler.handleVehicleCreation,
    handlePropertyPersistence: propertyHandler.handlePropertyPersistence,
    createNewProperty: propertyHandler.createNewProperty,
    updateExistingProperty: propertyHandler.updateExistingProperty,
  });

  // Other hooks
  const { handlePlateInput } = useVehicleInputHandlers(form.setValue);
  const { deleteVehicle: deleteVehicleAPI, loading: deletingVehicle } = useDeleteVehicle();
  const { vehicles } = useVehicles();
  const { userVehiclesWithDebts } = useUserVehiclesWithDebts();
  const { remove: removeImmovable } = useImmovables();
  const { removeIcon } = usePropertyIcons();
  const { removeProperty } = useEntityPersistence();

  // Notificar cambios en el estado de loading
  useEffect(() => {
    if (type === 'vehicle' && onLoadingChange) {
      onLoadingChange(vehicleHandler.loadingBulk);
    }
  }, [type, onLoadingChange, vehicleHandler.loadingBulk]);

  // Helper: Manejar submit de vehículo
  const handleVehicleSubmit = useCallback(async () => {
    const values = form.getValues();
    const normalizedPlate = (values?.plate ?? '').toString().trim().toUpperCase();
    const municipality = (values?.municipality ?? '').toString().trim();

    if (!normalizedPlate) {
      toast.show({
        severity: 'error',
        summary: 'Placa requerida',
        detail: 'Ingresa una placa válida',
        life: 4000,
      });
      return;
    }

    if (!municipality) {
      toast.show({
        severity: 'error',
        summary: 'Municipio requerido',
        detail: 'Selecciona un municipio',
        life: 4000,
      });
      return;
    }

    if (mode === 'create') {
      const plateExistsInUserVehicles = userVehiclesWithDebts.some((v) => v.plate?.toUpperCase() === normalizedPlate);
      const plateExistsInVehicles = vehicles.some((v) => v.plate?.toUpperCase() === normalizedPlate);

      if (plateExistsInUserVehicles || plateExistsInVehicles) {
        toast.show({
          severity: 'success',
          summary: 'Vehículo ya existe',
          detail: `La placa ${normalizedPlate} ya está en "Mis vehículos". No es necesario agregarla.`,
          life: 5000,
        });
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const { filteredInputs, documentSuffix } = await vehicleProcessor.processVehicleInfo(
        normalizedPlate,
        municipality
      );
      vehicleHandler.setPendingVehicleInputs(filteredInputs);
      vehicleHandler.setOwnerDocumentSuffix(documentSuffix);
      setIsSubmitting(false);
      dialogs.setShowOwnerConfirm(true);
    } catch (error: unknown) {
      setIsSubmitting(false);
      vehicleHandler.handleVehicleError(error);
      dialogs.setShowNoMatchesDialog(true);
    }
  }, [
    form.getValues,
    toast,
    vehicleProcessor.processVehicleInfo,
    vehicleHandler,
    mode,
    userVehiclesWithDebts,
    vehicles,
    dialogs,
  ]);

  // Helper: Manejar submit de propiedad
  const handlePropertySubmit = useCallback(async () => {
    setIsSubmitting(true);
    try {
      await submission.commitEntity();
      toast.show({
        severity: 'success',
        summary: 'Propiedad creada correctamente',
        detail: 'Tu propiedad fue creada exitosamente.',
        life: 4000,
      });
      if (mode === 'create' && type === 'property') {
        onPropertyCreated?.();
      }
      onHide();
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : 'Lo sentimos, encontramos un error inesperado. Por favor intente nuevamente.';
      toast.show({
        severity: 'error',
        summary: 'Error al crear propiedad',
        detail: errorMessage,
        life: 5000,
      });
    } finally {
      setIsSubmitting(false);
    }
  }, [submission.commitEntity, toast, mode, type, onPropertyCreated, onHide]);

  // Para vehículos, primero consultar información por placa y luego mostrar el dialog de confirmación
  // Para propiedades, crear directamente sin diálogo de confirmación
  const handleSubmitOpenConfirm = form.handleSubmit(async (data, event) => {
    if (event) {
      event.preventDefault();
    }

    if (type === 'vehicle') {
      await handleVehicleSubmit();
    } else {
      await handlePropertySubmit();
    }
  });

  // Helper: Buscar departamento por nombre
  const findDepartmentByName = useCallback(
    (departmentName: string) => {
      if (departments.length === 0) return null;
      return departments.find((d) => d.name === departmentName) ?? null;
    },
    [departments]
  );

  // Helper: Establecer departamento seleccionado
  const setSelectedDepartment = useCallback(
    (departmentId: number) => {
      selectDepartment(departmentId);
      form.setValue('department', departmentId);
    },
    [selectDepartment, form.setValue]
  );

  // Helper: Preseleccionar departamento para propiedades
  const preselectPropertyDepartment = useCallback(() => {
    const isPropertyEditMode = type === 'property' && mode === 'edit';
    if (!isPropertyEditMode) {
      selectDepartment(null);
      return;
    }

    const initialDepartmentName = initialProperty?.meta?.department;
    if (!initialDepartmentName) {
      return;
    }

    const foundDepartment = findDepartmentByName(initialDepartmentName);
    if (foundDepartment) {
      setSelectedDepartment(foundDepartment.id);
    }
  }, [type, mode, initialProperty, findDepartmentByName, setSelectedDepartment, selectDepartment]);

  // Helper: Resetear estado del dialog
  const resetDialogState = useCallback(() => {
    dialogs.resetDialogs();
    vehicleHandler.setPendingVehicleInputs(null);
    vehicleHandler.setOwnerDocumentSuffix('***');
    vehicleHandler.setPendingDepartmentName('');
    vehicleHandler.setPendingMunicipalityName('');
  }, [dialogs, vehicleHandler]);

  // Helper: Resetear selecciones para modo creación
  const resetSelectionsForCreate = useCallback(() => {
    iconSelector.handleSelect(0);
    selectDepartment(null);
  }, [iconSelector.handleSelect, selectDepartment]);

  // Helper: Inicializar selecciones según el modo
  const initializeSelections = useCallback(() => {
    const isPropertyEditMode = type === 'property' && mode === 'edit';
    if (isPropertyEditMode) {
      iconSelector.preselectIcon();
      preselectPropertyDepartment();
    } else {
      resetSelectionsForCreate();
    }
  }, [type, mode, iconSelector.preselectIcon, preselectPropertyDepartment, resetSelectionsForCreate]);

  // Handler: Inicializar dialog al abrir
  const handleDialogShow = useCallback(() => {
    form.initializeForm();
    initializeSelections();
    resetDialogState();
  }, [form.initializeForm, initializeSelections, resetDialogState]);

  // Helper: Eliminar vehículo
  const handleDeleteVehicle = useCallback(async () => {
    if (!initialVehicle) return;

    setIsDeleting(true);
    try {
      await deleteVehicleAPI(initialVehicle.id);
      toast.show({
        severity: 'success',
        summary: 'Vehículo eliminado',
        detail: 'El vehículo ha sido eliminado correctamente.',
        life: 4000,
      });
      dialogs.setShowDelete(false);
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : 'Lo sentimos, encontramos un error inesperado. Por favor intente nuevamente.';
      toast.show({
        severity: 'error',
        summary: 'Error al eliminar vehículo',
        detail: errorMessage,
        life: 5000,
      });
    } finally {
      setIsDeleting(false);
    }
  }, [initialVehicle, deleteVehicleAPI, toast, dialogs]);

  // Helper: Eliminar propiedad
  const handleDeleteProperty = useCallback(async () => {
    if (!initialProperty) return;

    setIsDeleting(true);
    try {
      await removeImmovable(initialProperty.id);
      removeProperty(initialProperty.id);
      removeIcon(initialProperty.id);
      toast.show({
        severity: 'success',
        summary: 'Propiedad eliminada',
        detail: 'La propiedad ha sido eliminada correctamente.',
        life: 4000,
      });
      onPropertyDeleted?.();
      dialogs.setShowDelete(false);
      onHide();
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : 'Lo sentimos, encontramos un error inesperado. Por favor intente nuevamente.';
      toast.show({
        severity: 'error',
        summary: 'Error al eliminar propiedad',
        detail: errorMessage,
        life: 5000,
      });
    } finally {
      setIsDeleting(false);
    }
  }, [initialProperty, removeImmovable, removeProperty, removeIcon, toast, onPropertyDeleted, dialogs, onHide]);

  // Handler: Confirmar eliminación
  const handleConfirmDelete = useCallback(async () => {
    if (type === 'vehicle') {
      await handleDeleteVehicle();
    } else if (type === 'property') {
      await handleDeleteProperty();
    }
  }, [type, handleDeleteVehicle, handleDeleteProperty]);

  return {
    form,
    dialogs,
    iconSelector,
    locationResolver,
    cache,
    vehicleProcessor,
    vehicleHandler,
    propertyHandler,
    submission,
    handlePlateInput,
    handleVehicleSubmit,
    handlePropertySubmit,
    handleSubmitOpenConfirm,
    handleDeleteVehicle,
    handleDeleteProperty,
    handleConfirmDelete,
    handleDialogShow,
    isSubmitting,
    isDeleting,
    deletingVehicle,
    findDepartmentByName,
    setSelectedDepartment,
    preselectPropertyDepartment,
    resetDialogState,
    resetSelectionsForCreate,
    initializeSelections,
    finalConfirmLabel,
    subtitle,
    documentTypes,
    vehicleMunicipalities,
    KNOWN_VEHICLE_MUNICIPALITIES,
    departmentOptions,
    municipalityOptions: locationMunicipalityOptions,
    loadingDepartments,
    loadingMunicipalities,
    selectDepartment,
  };
};
