'use client';

import { useState, useCallback } from 'react';
import { useToast } from '@/contexts/ToastProvider';
import {
  useLocation,
  useCreateVehiclesBulk,
  useUserVehicles,
  usePlateValidation,
  useEphemeralVehicleForm,
} from '@/hooks';
import { Municipality } from '@/core/entities/location.entity';
import { useLocationResolver } from '@/hooks/useLocationResolver';
import { findDepartmentIdByName } from '@/helpers/vehicle-location.helper';
import { CreateVehicleInput, UserVehicle } from '@/core/entities/vehicle.entity';
import { VehicleData } from '@/types/validity.types';
import { buildDefaultVehicleValidities } from '@/utils/validityBuilder';
import { buildValidityCacheKey, setCachedValidity, ValidityCacheEntry } from '@/utils/validityCache';
import { getDepartamentalInformation } from '@/helpers/departamental-information';
import { searchTransitDebtAction } from '@/actions/transit/search-transit-debt.action';
import {
  getDepartmentNameById,
  getEphemeralDebtKey,
  mapCreateInputToVehicleData,
} from '@/helpers/vehiclePayments.utils';
import { mapTransitDebtToMunicipalInformation } from '@/utils/transit-debt.mapper';
import { mapTransitDebtToCreateInputs } from '@/utils/transit-to-create-input.mapper';
import { createPazYSalvoCacheEntry } from '@/helpers/municipal-validity-cache.helper';
import type { TransitDebtEntity } from '@/core/use-cases/transit/search-transit-debt.use-case';

// ============================================================================
// TYPES
// ============================================================================

/**
 * Opciones de configuración para el hook useEphemeralVehicles
 */
interface UseEphemeralVehiclesOptions {
  /** Lista de vehículos actuales */
  vehicles: VehicleData[];
  /** Lista de vehículos del usuario con deudas */
  userVehiclesWithDebts: UserVehicle[];
  /** Mapa de deudas efímeras (clave: placa-departamento, valor: entrada de cache) */
  ephemeralDebts: Map<string, ValidityCacheEntry>;
  /** Función para actualizar el mapa de deudas efímeras */
  setEphemeralDebts: React.Dispatch<React.SetStateAction<Map<string, ValidityCacheEntry>>>;
}

/**
 * Retorno del hook useEphemeralVehicles
 */
interface UseEphemeralVehiclesReturn {
  /** Lista de vehículos efímeros agregados */
  ephemeralVehicles: VehicleData[];
  /** Función para actualizar la lista de vehículos efímeros */
  setEphemeralVehicles: React.Dispatch<React.SetStateAction<VehicleData[]>>;
  /** Valor del input de placa */
  plateInput: string;
  /** Función para actualizar el input de placa */
  setPlateInput: React.Dispatch<React.SetStateAction<string>>;
  /** Municipio seleccionado */
  municipality: string | null;
  /** Función para actualizar el municipio seleccionado */
  setMunicipality: React.Dispatch<React.SetStateAction<string | null>>;
  /** Indica si se está cargando información del vehículo */
  isLoadingVehicleInfo: boolean;
  /** Indica si se debe mostrar el diálogo de confirmación */
  showConfirmDialog: boolean;
  /** Función para actualizar la visibilidad del diálogo de confirmación */
  setShowConfirmDialog: React.Dispatch<React.SetStateAction<boolean>>;
  /** Indica si se debe mostrar el diálogo de "no se encontraron resultados" */
  showNoMatchesDialog: boolean;
  /** Función para actualizar la visibilidad del diálogo de "no se encontraron resultados" */
  setShowNoMatchesDialog: React.Dispatch<React.SetStateAction<boolean>>;
  /** Inputs de vehículo pendientes de confirmación */
  pendingVehicleInputs: CreateVehicleInput[] | null;
  /** Últimos 3 dígitos del documento del propietario */
  ownerDocumentSuffix: string;
  /** Placa del vehículo actual */
  currentPlate: string;
  /** Indica si se debe guardar el vehículo en el garaje */
  saveToGarage: boolean;
  /** Función para actualizar si se debe guardar en el garaje */
  setSaveToGarage: React.Dispatch<React.SetStateAction<boolean>>;
  /** Mapa de municipios por departamento */
  municipalitiesMap: Map<number, Municipality[]>;
  /** Handler para cambios en el input de placa */
  handlePlateInputChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  /** Handler para cambios en el selector de municipio */
  handleMunicipalityChange: (municipality: string | null) => void;
  /** Handler para agregar una placa */
  handleAddPlateClick: () => Promise<void>;
  /** Handler para confirmar el propietario */
  handleConfirmOwner: (saveToGarage?: boolean) => Promise<void>;
  /** Handler para cancelar la confirmación */
  handleCancelConfirm: () => void;
  /** Handler para cerrar el diálogo de "no se encontraron resultados" */
  handleCloseNoMatches: () => void;
  /** Función para validar el formato de placa */
  isValidPlateFormat: (plate: string) => boolean;
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Extrae los últimos 3 dígitos del documento del propietario
 * @param ownerDocument - Documento del propietario (puede ser string o number)
 * @returns Últimos 3 dígitos del documento o '***' si no hay documento
 */
const extractOwnerDocumentSuffix = (ownerDocument: string | number | undefined): string => {
  if (!ownerDocument) return '***';

  const docString = String(ownerDocument).trim();
  if (docString.length >= 3) {
    return docString.slice(-3);
  }
  if (docString.length > 0) {
    return docString.padStart(3, '0');
  }
  return '***';
};

/**
 * Extrae los años de deuda de la información municipal
 * @param municipalInformation - Información municipal
 * @returns Array de años de deuda ordenados descendente
 */
const extractDebtYears = (municipalInformation: Array<{ validity: number | string }>): number[] => {
  return municipalInformation
    .map((m) => {
      const year = Number.parseInt(m.validity.toString(), 10);
      return Number.isNaN(year) ? null : year;
    })
    .filter((year): year is number => year !== null && year > 1900 && year < 2100)
    .sort((a, b) => b - a);
};

/**
 * Guarda una entrada de cache en el sistema de cache y en ephemeralDebts
 * @param cacheEntry - Entrada de cache a guardar
 * @param plate - Placa del vehículo
 * @param departmentName - Nombre del departamento
 * @param setEphemeralDebts - Función para actualizar ephemeralDebts
 */
const saveDebtToCache = (
  cacheEntry: ValidityCacheEntry,
  plate: string,
  departmentName: string,
  setEphemeralDebts: React.Dispatch<React.SetStateAction<Map<string, ValidityCacheEntry>>>
): void => {
  const cacheKey = buildValidityCacheKey({
    plate,
    department: departmentName,
    title: 'Tran. Municipal',
  });

  if (cacheKey) {
    setCachedValidity(cacheKey, cacheEntry);
  }

  const ephemeralKey = getEphemeralDebtKey(plate, departmentName);
  setEphemeralDebts((prev) => new Map(prev).set(ephemeralKey, cacheEntry));
};

/**
 * Crea una entrada de cache para deudas con información municipal
 * @param transitDebt - Deuda de tránsito
 * @param municipalInformation - Información municipal
 * @param departmentName - Nombre del departamento
 * @param normalizedPlate - Placa normalizada
 * @returns Entrada de cache o null si no hay información departamental
 */
const createDebtCacheEntry = (
  transitDebt: TransitDebtEntity,
  municipalInformation: ReturnType<typeof mapTransitDebtToMunicipalInformation>,
  departmentName: string,
  normalizedPlate: string
): ValidityCacheEntry | null => {
  const deptInfo = getDepartamentalInformation(departmentName.toLowerCase());
  if (!deptInfo) return null;

  const debtYears = extractDebtYears(municipalInformation);
  const totalAmount =
    transitDebt.totalAmount ??
    municipalInformation.reduce((sum, info) => sum + info.totalTransit + info.totalConsortium + info.transitSystem, 0);

  return {
    validities: {
      departmentalInformation: [],
      municipalInformation,
    },
    deptInfo,
    plate: normalizedPlate,
    department: departmentName,
    totalAmount,
    hasDebts: transitDebt.totalDebts > 0,
    cachedAt: Date.now(),
    debtYears: debtYears.length > 0 ? debtYears : undefined,
  };
};

/**
 * Valida si una placa ya existe en alguna de las listas de vehículos
 * @param plate - Placa a validar
 * @param userVehiclesWithDebts - Lista de vehículos del usuario
 * @param vehicles - Lista de vehículos actuales
 * @param ephemeralVehicles - Lista de vehículos efímeros
 * @returns Objeto con información sobre dónde existe la placa
 */
const checkPlateExists = (
  plate: string,
  userVehiclesWithDebts: UserVehicle[],
  vehicles: VehicleData[],
  ephemeralVehicles: VehicleData[]
): {
  existsInUserVehicles: boolean;
  existsInVehicles: boolean;
  existsInEphemeral: boolean;
} => {
  const normalizedPlate = plate.toUpperCase();
  return {
    existsInUserVehicles: userVehiclesWithDebts.some((v) => v.plate?.toUpperCase() === normalizedPlate),
    existsInVehicles: vehicles.some((v) => v.plate?.toUpperCase() === normalizedPlate),
    existsInEphemeral: ephemeralVehicles.some((v) => v.plate?.toUpperCase() === normalizedPlate),
  };
};

/**
 * Valida el input de placa y municipio
 * @param plateInput - Input de placa
 * @param municipality - Municipio seleccionado
 * @param normalizePlate - Función para normalizar placa
 * @param isValidPlateFormat - Función para validar formato de placa
 * @returns Objeto con validación y valores normalizados
 */
const validatePlateInput = (
  plateInput: string,
  municipality: string | null,
  normalizePlate: (plate: string) => string,
  isValidPlateFormat: (plate: string) => boolean
): {
  isValid: boolean;
  normalizedPlate: string;
  selectedMunicipality: string;
  error?: { severity: 'error' | 'success' | 'info' | 'warn'; summary: string; detail: string; life: number };
} => {
  const normalizedPlate = normalizePlate(plateInput);

  if (!normalizedPlate) {
    return {
      isValid: false,
      normalizedPlate: '',
      selectedMunicipality: '',
      error: {
        severity: 'error',
        summary: 'Placa requerida',
        detail: 'Ingresa una placa válida',
        life: 4000,
      },
    };
  }

  if (!isValidPlateFormat(normalizedPlate)) {
    return {
      isValid: false,
      normalizedPlate,
      selectedMunicipality: '',
      error: {
        severity: 'error',
        summary: 'Formato de placa inválido',
        detail: 'Ejemplos: ABC123, ABC12D, AB123, CD0123, EJ245',
        life: 5000,
      },
    };
  }

  const selectedMunicipality = typeof municipality === 'string' ? municipality.trim() : municipality ?? '';

  if (!selectedMunicipality) {
    return {
      isValid: false,
      normalizedPlate,
      selectedMunicipality: '',
      error: {
        severity: 'error',
        summary: 'Municipio requerido',
        detail: 'Selecciona un municipio',
        life: 4000,
      },
    };
  }

  return {
    isValid: true,
    normalizedPlate,
    selectedMunicipality,
  };
};

// ============================================================================
// HOOK
// ============================================================================

/**
 * Hook para manejar vehículos efímeros (temporales para pago único).
 *
 * Este hook proporciona toda la funcionalidad necesaria para agregar vehículos
 * efímeros a la lista de pagos, incluyendo validación de placas, búsqueda de
 * deudas de tránsito, normalización de departamentos y gestión de cache.
 *
 * @param options - Opciones de configuración del hook
 * @returns Objeto con estados y handlers para gestionar vehículos efímeros
 *
 * @example
 * ```typescript
 * const {
 *   ephemeralVehicles,
 *   plateInput,
 *   municipality,
 *   handleAddPlateClick,
 *   handleConfirmOwner,
 *   isLoadingVehicleInfo,
 * } = useEphemeralVehicles({
 *   vehicles,
 *   userVehiclesWithDebts,
 *   ephemeralDebts,
 *   setEphemeralDebts,
 * });
 *
 * // Agregar una placa
 * await handleAddPlateClick();
 *
 * // Confirmar propietario y guardar en garaje
 * await handleConfirmOwner(true);
 * ```
 *
 * @remarks
 * - El hook valida automáticamente el formato de placa colombiana
 * - Normaliza nombres de departamentos usando utilidades centralizadas
 * - Gestiona cache de deudas para mejorar rendimiento
 * - Previene llamadas duplicadas mediante ref de procesamiento
 */
export const useEphemeralVehicles = ({
  vehicles,
  userVehiclesWithDebts,
  ephemeralDebts,
  setEphemeralDebts,
}: UseEphemeralVehiclesOptions): UseEphemeralVehiclesReturn => {
  const { show } = useToast();

  // Hooks externos
  const { departments } = useLocation();
  const { createVehicles } = useCreateVehiclesBulk();
  const { refetch: refetchUserVehicles } = useUserVehicles();

  // ✨ OPTIMIZACIÓN: Usar useLocationResolver para búsqueda inteligente de ubicaciones
  const locationResolver = useLocationResolver({
    departments,
    knownVehicleMunicipalities: new Set(['Bucaramanga', 'Girón', 'Floridablanca', 'Barrancabermeja']),
  });

  // Hooks de validación y formulario
  const { isValidPlateFormat, filterPlateInput, normalizePlate } = usePlateValidation();
  const formState = useEphemeralVehicleForm(filterPlateInput);

  // Estados locales
  const [ephemeralVehicles, setEphemeralVehicles] = useState<VehicleData[]>([]);

  /**
   * Procesa la deuda de tránsito y la guarda en cache
   * @param transitDebt - Deuda de tránsito
   * @param departmentName - Nombre del departamento normalizado
   * @param normalizedPlate - Placa normalizada
   */
  const processAndCacheDebt = useCallback(
    (transitDebt: TransitDebtEntity, departmentName: string | null, normalizedPlate: string): void => {
      if (!departmentName) return;

      const municipalInformation = mapTransitDebtToMunicipalInformation(transitDebt);

      // Caso 1: Hay deudas
      if (municipalInformation.length > 0 && transitDebt.totalDebts > 0) {
        const cacheEntry = createDebtCacheEntry(transitDebt, municipalInformation, departmentName, normalizedPlate);
        if (cacheEntry) {
          saveDebtToCache(cacheEntry, normalizedPlate, departmentName, setEphemeralDebts);
        }
      }
      // Caso 2: No hay deudas (Paz y Salvo)
      else if (transitDebt.totalDebts === 0) {
        const cacheEntry = createPazYSalvoCacheEntry(normalizedPlate, departmentName);
        if (cacheEntry) {
          saveDebtToCache(cacheEntry, normalizedPlate, departmentName, setEphemeralDebts);
        }
      }
    },
    [setEphemeralDebts]
  );

  /**
   * Procesa la respuesta de la API de tránsito y prepara los datos del vehículo
   * @param transitDebt - Deuda de tránsito
   * @param selectedMunicipality - Municipio seleccionado
   * @param normalizedPlate - Placa normalizada
   */
  const processTransitDebt = useCallback(
    async (
      transitDebt: TransitDebtEntity,
      selectedMunicipality: string,
      normalizedPlate: string
    ): Promise<{ success: boolean; createInputs?: CreateVehicleInput[] }> => {
      // Validar si el API indica que no fue exitoso
      if (transitDebt.raw.exitoso === false) {
        formState.setIsLoadingVehicleInfo(false);
        formState.setShowNoMatchesDialog(true);
        return { success: false };
      }

      // Verificación de seguridad: si exitoso es true pero no hay vehicle, también es un error
      if (!transitDebt.vehicle?.placa) {
        formState.setIsLoadingVehicleInfo(false);
        formState.setShowNoMatchesDialog(true);
        return { success: false };
      }

      const rawDepartmentName = transitDebt.vehicle.departamento?.trim();

      // Guardar el municipio seleccionado
      if (selectedMunicipality) {
        formState.setPendingMunicipalityName(selectedMunicipality);
      }

      // ✨ OPTIMIZACIÓN: Usar estrategia de prioridades para buscar ubicación desde municipio
      // PRIORIDAD 1: Buscar en municipios conocidos (Santander) - 1 llamada si no está cargado
      // PRIORIDAD 2: Buscar en mapas ya cargados - 0 llamadas
      // PRIORIDAD 3: Fallback - cargar solo si es necesario
      const locationFromMunicipality = await locationResolver.findLocationFromSelectedMunicipality(
        selectedMunicipality,
        formState.municipalitiesMap
      );

      // Actualizar el mapa de municipios con el resultado del locationResolver
      // Esto asegura que los municipios cargados estén disponibles para futuras búsquedas
      if (
        locationFromMunicipality.departmentId &&
        !formState.municipalitiesMap.has(locationFromMunicipality.departmentId)
      ) {
        // Si se encontró un departamento pero no está en nuestro mapa, sincronizar con locationResolver
        const resolverMap = locationResolver.municipalitiesMap;
        if (resolverMap.has(locationFromMunicipality.departmentId)) {
          formState.setMunicipalitiesMap((prev) => {
            const next = new Map(prev);
            next.set(locationFromMunicipality.departmentId!, resolverMap.get(locationFromMunicipality.departmentId!)!);
            return next;
          });
        }
      }

      // Determinar el nombre del departamento
      // Priorizar: 1) Departamento encontrado desde municipio, 2) Departamento de la API, 3) Normalizar desde raw
      let departmentName: string | null = null;

      if (locationFromMunicipality.departmentName) {
        // Usar el departamento encontrado desde el municipio (más confiable)
        departmentName = locationFromMunicipality.departmentName;
      } else if (rawDepartmentName) {
        // Si no se encontró desde municipio, intentar usar el de la API
        // Buscar por ID si tenemos departmentId
        if (locationFromMunicipality.departmentId) {
          const foundDept = departments.find((d) => d.id === locationFromMunicipality.departmentId);
          if (foundDept) {
            departmentName = foundDept.name;
          } else {
            // Si no se encuentra por ID, buscar por nombre normalizado
            const departmentId = findDepartmentIdByName(rawDepartmentName, departments);
            if (departmentId) {
              const foundDept = departments.find((d) => d.id === departmentId);
              departmentName = foundDept?.name ?? rawDepartmentName;
            } else {
              departmentName = rawDepartmentName;
            }
          }
        } else {
          // Buscar por nombre
          const departmentId = findDepartmentIdByName(rawDepartmentName, departments);
          if (departmentId) {
            const foundDept = departments.find((d) => d.id === departmentId);
            departmentName = foundDept?.name ?? rawDepartmentName;
          } else {
            departmentName = rawDepartmentName;
          }
        }
      }

      if (departmentName) {
        formState.setPendingDepartmentName(departmentName);
      }

      // Usar el mapa actualizado (puede incluir municipios cargados por locationResolver)
      const updatedMunicipalitiesMap = formState.municipalitiesMap;

      // Mapear TransitDebtEntity → CreateVehicleInput[]
      // ✨ OPTIMIZACIÓN: Usar los IDs encontrados por locationResolver si están disponibles
      let createInputs = mapTransitDebtToCreateInputs(
        transitDebt,
        departments,
        updatedMunicipalitiesMap,
        departmentName ?? undefined,
        selectedMunicipality ?? undefined
      );

      // Actualizar createInputs con los IDs encontrados por locationResolver (si están disponibles)
      if (locationFromMunicipality.departmentId || locationFromMunicipality.municipalityId) {
        createInputs = locationResolver.updateCreateInputsWithIds(
          createInputs,
          locationFromMunicipality.departmentId,
          locationFromMunicipality.municipalityId,
          selectedMunicipality,
          updatedMunicipalitiesMap
        );
      }

      // Extraer documento del propietario
      const owner = transitDebt.owner;
      const ownerDocument = owner?.numeroDocumento ?? owner?.nume_doc;
      const documentSuffix = extractOwnerDocumentSuffix(ownerDocument);

      formState.setOwnerDocumentSuffix(documentSuffix);
      formState.setCurrentPlate(normalizedPlate);
      formState.setPendingVehicleInputs(createInputs);

      // Procesar y guardar deuda en cache
      processAndCacheDebt(transitDebt, departmentName, normalizedPlate);

      return { success: true, createInputs };
    },
    [
      departments,
      formState.municipalitiesMap,
      formState.setIsLoadingVehicleInfo,
      formState.setShowNoMatchesDialog,
      formState.setPendingMunicipalityName,
      formState.setPendingDepartmentName,
      formState.setOwnerDocumentSuffix,
      formState.setCurrentPlate,
      formState.setPendingVehicleInputs,
      formState.setMunicipalitiesMap,
      processAndCacheDebt,
      locationResolver,
    ]
  );

  /**
   * Handler para agregar una placa y buscar información del vehículo
   */
  const handleAddPlateClick = useCallback(async () => {
    // Prevenir llamadas duplicadas
    if (formState.isProcessingRef.current) {
      return;
    }

    // Validar input
    const validation = validatePlateInput(
      formState.plateInput,
      formState.municipality,
      normalizePlate,
      isValidPlateFormat
    );

    if (!validation.isValid) {
      show(validation.error!);
      return;
    }

    const { normalizedPlate, selectedMunicipality } = validation;

    // Validar si la placa ya existe
    const plateCheck = checkPlateExists(normalizedPlate, userVehiclesWithDebts, vehicles, ephemeralVehicles);

    if (plateCheck.existsInUserVehicles || plateCheck.existsInVehicles) {
      show({
        severity: 'success',
        summary: 'Vehículo ya existe',
        detail: `La placa ${normalizedPlate} ya está en "Mis vehículos". No es necesario agregarla.`,
        life: 5000,
      });
      formState.setPlateInput('');
      return;
    }

    if (plateCheck.existsInEphemeral) {
      show({
        severity: 'info',
        summary: 'Vehículo ya añadido',
        detail: `La placa ${normalizedPlate} ya está en la lista de vehículos a pagar.`,
        life: 4000,
      });
      formState.setPlateInput('');
      return;
    }

    // Marcar como procesando
    formState.isProcessingRef.current = true;
    formState.setIsLoadingVehicleInfo(true);

    try {
      // Llamar a API de tránsito
      const transitResult = await searchTransitDebtAction({
        plate: normalizedPlate,
        municipio: selectedMunicipality,
      });

      // Validar si el API indica que no fue exitoso o si no hay datos
      if (!transitResult.success || !transitResult.data || transitResult.data.raw.exitoso === false) {
        formState.isProcessingRef.current = false;
        formState.setIsLoadingVehicleInfo(false);
        formState.setShowNoMatchesDialog(true);
        return;
      }

      // Procesar respuesta
      const result = await processTransitDebt(transitResult.data, selectedMunicipality, normalizedPlate);

      if (!result.success) {
        formState.isProcessingRef.current = false;
        return;
      }

      // Mostrar diálogo de confirmación
      formState.isProcessingRef.current = false;
      formState.setIsLoadingVehicleInfo(false);
      formState.setShowConfirmDialog(true);
    } catch (error: unknown) {
      formState.isProcessingRef.current = false;
      formState.setIsLoadingVehicleInfo(false);

      const errorMessage =
        error instanceof Error ? error.message : 'No fue posible obtener la información del vehículo.';

      show({
        severity: 'error',
        summary: 'Error al consultar información',
        detail: errorMessage,
        life: 5000,
      });
    }
  }, [
    formState.plateInput,
    formState.municipality,
    formState.isProcessingRef,
    formState.setIsLoadingVehicleInfo,
    formState.setShowNoMatchesDialog,
    formState.setShowConfirmDialog,
    formState.setPlateInput,
    userVehiclesWithDebts,
    vehicles,
    ephemeralVehicles,
    normalizePlate,
    isValidPlateFormat,
    show,
    processTransitDebt,
  ]);

  /**
   * Helper: Obtener nombre del municipio desde el mapa
   * @param municipalityId - ID del municipio
   * @param municipalitiesMap - Mapa de municipios
   * @returns Nombre del municipio o string vacío
   */
  const getMunicipalityName = useCallback(
    (municipalityId: number | undefined, municipalitiesMap: Map<number, Municipality[]>): string => {
      if (!municipalityId) return '';

      for (const [, municipalities] of municipalitiesMap.entries()) {
        const municipality = municipalities.find((m) => m.id === municipalityId);
        if (municipality) {
          return municipality.name;
        }
      }
      return '';
    },
    []
  );

  /**
   * Helper: Guardar vehículo en garaje
   */
  const handleSaveToGarage = useCallback(async () => {
    if (!formState.pendingVehicleInputs) return;

    try {
      await createVehicles(formState.pendingVehicleInputs);
      await refetchUserVehicles();

      show({
        severity: 'success',
        summary: 'Vehículo añadido',
        detail: `El vehículo ${formState.currentPlate} ha sido añadido a tu garaje.`,
        life: 4000,
      });

      formState.clearFormState();
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'No fue posible añadir el vehículo al garaje.';
      show({
        severity: 'error',
        summary: 'Error al añadir vehículo',
        detail: errorMessage,
        life: 5000,
      });
    }
  }, [
    formState.pendingVehicleInputs,
    formState.currentPlate,
    formState.clearFormState,
    createVehicles,
    refetchUserVehicles,
    show,
  ]);

  /**
   * Helper: Obtener nombre del municipio desde vehicleInput
   */
  const getMunicipalityNameFromInput = useCallback(
    (vehicleInput: CreateVehicleInput): string => {
      const municipalityName = getMunicipalityName(vehicleInput.municipalityId, formState.municipalitiesMap);
      return municipalityName || (formState.pendingMunicipalityName ?? '');
    },
    [formState.municipalitiesMap, formState.pendingMunicipalityName, getMunicipalityName]
  );

  /**
   * Helper: Obtener nombre del departamento desde vehicleInput
   */
  const getRawDepartmentName = useCallback(
    (vehicleInput: CreateVehicleInput): string | undefined => {
      if (vehicleInput.departmentId) {
        return getDepartmentNameById(vehicleInput.departmentId, departments) ?? formState.pendingDepartmentName;
      }
      return formState.pendingDepartmentName;
    },
    [departments, formState.pendingDepartmentName]
  );

  /**
   * Helper: Normalizar nombre del departamento usando locationResolver optimizado
   */
  const normalizeDepartmentNameFromInput = useCallback(
    async (rawDepartmentName: string | undefined, municipalityName: string): Promise<string> => {
      // ✨ OPTIMIZACIÓN: Usar locationResolver para buscar desde municipio primero
      if (municipalityName) {
        const locationInfo = await locationResolver.findLocationFromSelectedMunicipality(
          municipalityName,
          formState.municipalitiesMap
        );

        if (locationInfo.departmentName) {
          return locationInfo.departmentName;
        }

        // Si se encontró departmentId pero no nombre, buscar en departments
        if (locationInfo.departmentId) {
          const foundDept = departments.find((d) => d.id === locationInfo.departmentId);
          if (foundDept) {
            return foundDept.name;
          }
        }
      }

      // Fallback: buscar por nombre si tenemos rawDepartmentName
      if (rawDepartmentName) {
        const departmentId = findDepartmentIdByName(rawDepartmentName, departments);
        if (departmentId) {
          const foundDept = departments.find((d) => d.id === departmentId);
          if (foundDept) {
            return foundDept.name;
          }
        }
        return rawDepartmentName;
      }

      return '';
    },
    [departments, formState.municipalitiesMap, locationResolver]
  );

  /**
   * Helper: Crear vehicleData con validities
   */
  const createVehicleData = useCallback(
    (vehicleInput: CreateVehicleInput, departmentName: string, municipalityName: string): VehicleData => {
      const vehicleData = mapCreateInputToVehicleData(vehicleInput, departmentName || undefined, municipalityName);
      const validities = buildDefaultVehicleValidities();
      vehicleData.validities = validities;
      return vehicleData;
    },
    []
  );

  /**
   * Helper: Cargar deuda desde cache si no existe en ephemeralDebts
   */
  const loadDebtFromCacheIfNeeded = useCallback(
    async (plate: string, departmentName: string): Promise<void> => {
      if (!departmentName) {
        return;
      }

      const ephemeralKey = getEphemeralDebtKey(plate, departmentName);
      const existingDebt = ephemeralDebts.get(ephemeralKey);

      if (existingDebt) {
        return;
      }

      const cacheKey = buildValidityCacheKey({
        plate,
        department: departmentName,
        title: 'Tran. Municipal',
      });

      if (!cacheKey) {
        return;
      }

      const cached = await import('@/utils/validityCache').then((m) => m.getCachedValidity(cacheKey));
      if (cached) {
        setEphemeralDebts((prev) => new Map(prev).set(ephemeralKey, cached));
      }
    },
    [ephemeralDebts, setEphemeralDebts]
  );

  /**
   * Helper: Añadir vehículo efímero
   */
  const handleAddEphemeralVehicle = useCallback(async () => {
    if (!formState.pendingVehicleInputs || formState.pendingVehicleInputs.length === 0) {
      return;
    }

    try {
      const vehicleInput = formState.pendingVehicleInputs[0];

      // Obtener nombres de ubicación
      const municipalityName = getMunicipalityNameFromInput(vehicleInput);
      const rawDepartmentName = getRawDepartmentName(vehicleInput);
      const departmentName = await normalizeDepartmentNameFromInput(rawDepartmentName, municipalityName);

      // Crear vehicleData y agregarlo a la lista
      const vehicleData = createVehicleData(vehicleInput, departmentName, municipalityName);
      setEphemeralVehicles((prev) => {
        const newVehicles = [...prev, vehicleData];
        return newVehicles;
      });

      // Cargar deuda desde cache si es necesario
      await loadDebtFromCacheIfNeeded(vehicleData.plate, departmentName);

      show({
        severity: 'success',
        summary: 'Vehículo añadido',
        detail: `El vehículo ${formState.currentPlate} ha sido añadido para pago.`,
        life: 4000,
      });

      formState.clearFormState();
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'No fue posible añadir el vehículo efímero.';
      show({
        severity: 'error',
        summary: 'Error al añadir vehículo',
        detail: errorMessage,
        life: 5000,
      });
    }
  }, [
    formState.pendingVehicleInputs,
    formState.currentPlate,
    formState.clearFormState,
    getMunicipalityNameFromInput,
    getRawDepartmentName,
    normalizeDepartmentNameFromInput,
    createVehicleData,
    loadDebtFromCacheIfNeeded,
    show,
  ]);

  /**
   * Handler para confirmar el propietario
   * @param saveToGarageParam - Si se debe guardar en el garaje (opcional)
   */
  const handleConfirmOwner = useCallback(
    async (saveToGarageParam?: boolean) => {
      if (!formState.pendingVehicleInputs || formState.pendingVehicleInputs.length === 0) {
        return;
      }

      const shouldSaveToGarage = saveToGarageParam ?? formState.saveToGarage;
      formState.setShowConfirmDialog(false);

      try {
        if (shouldSaveToGarage) {
          await handleSaveToGarage();
        } else {
          await handleAddEphemeralVehicle();
        }
      } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : 'No fue posible añadir el vehículo.';

        show({
          severity: 'error',
          summary: 'Error al añadir vehículo',
          detail: errorMessage,
          life: 5000,
        });
      }
    },
    [
      formState.pendingVehicleInputs,
      formState.saveToGarage,
      formState.setShowConfirmDialog,
      handleSaveToGarage,
      handleAddEphemeralVehicle,
      show,
    ]
  );

  /**
   * Handler para cancelar la confirmación
   */
  const handleCancelConfirm = useCallback(() => {
    formState.setShowConfirmDialog(false);
    formState.setPendingVehicleInputs(null);
    formState.setCurrentPlate('');
    formState.setSaveToGarage(false);
  }, [
    formState.setShowConfirmDialog,
    formState.setPendingVehicleInputs,
    formState.setCurrentPlate,
    formState.setSaveToGarage,
  ]);

  /**
   * Handler para cerrar el diálogo de "no se encontraron resultados"
   */
  const handleCloseNoMatches = useCallback(() => {
    formState.setShowNoMatchesDialog(false);
    formState.setPlateInput('');
  }, [formState.setShowNoMatchesDialog, formState.setPlateInput]);

  return {
    ephemeralVehicles,
    setEphemeralVehicles,
    plateInput: formState.plateInput,
    setPlateInput: formState.setPlateInput,
    municipality: formState.municipality,
    setMunicipality: formState.setMunicipality,
    isLoadingVehicleInfo: formState.isLoadingVehicleInfo,
    showConfirmDialog: formState.showConfirmDialog,
    setShowConfirmDialog: formState.setShowConfirmDialog,
    showNoMatchesDialog: formState.showNoMatchesDialog,
    setShowNoMatchesDialog: formState.setShowNoMatchesDialog,
    pendingVehicleInputs: formState.pendingVehicleInputs,
    ownerDocumentSuffix: formState.ownerDocumentSuffix,
    currentPlate: formState.currentPlate,
    saveToGarage: formState.saveToGarage,
    setSaveToGarage: formState.setSaveToGarage,
    municipalitiesMap: formState.municipalitiesMap,
    handlePlateInputChange: formState.handlePlateInputChange,
    handleMunicipalityChange: formState.handleMunicipalityChange,
    handleAddPlateClick,
    handleConfirmOwner,
    handleCancelConfirm,
    handleCloseNoMatches,
    isValidPlateFormat,
  };
};
