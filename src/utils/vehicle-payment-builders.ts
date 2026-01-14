import { computeDays } from '@/utils/validities';
import { UserVehicle } from '@/core/entities/vehicle.entity';
import { Municipality } from '@/core/entities/location.entity';
import { buildValidityCacheKey, getCachedValidity, getPendingRequest, ValidityCacheEntry } from '@/utils/validityCache';
import {
  getEphemeralDebtKey,
  getCachedValidityEntry as getCachedValidityEntryUtil,
} from '@/helpers/vehiclePayments.utils';

// ============================================================================
// TYPES
// ============================================================================

export interface VehicleHeaderData {
  plate: string;
  department: string;
  municipality: string;
  make: string;
  model: string;
  type: string;
  displacement: string;
  image?: string; // ✨ Agregar imagen del vehículo
}

export interface PaymentItemData {
  id: string;
  name: string;
  price: number;
  status: 'selected';
  isSelected: boolean;
  validity: string | undefined;
  daysRemaining: number | undefined;
  validities: string[] | undefined;
  showCheckbox: boolean;
}

export interface BuildPaymentsOptions {
  getUserVehicleById: (vehicleId: string) => UserVehicle | undefined;
  loadingVehicles: Set<string>;
  ephemeralDebts: Map<string, ValidityCacheEntry>;
  selected: Record<string, boolean>;
}

export interface GetMunicipalityNameOptions {
  municipalitiesMap: Map<number, Municipality[]>;
}

// ============================================================================
// HELPERS
// ============================================================================

/**
 * Helper local que delega en util para obtener entrada de cache,
 * preservando la firma usada actualmente en el componente.
 */
const getCachedValidityEntry = (
  plate?: string,
  department?: string,
  title?: string,
  ephemeralDebts?: Map<string, ValidityCacheEntry>,
  isEphemeral?: boolean
): ValidityCacheEntry | null => {
  return getCachedValidityEntryUtil(plate, department, title, {
    ephemeralDebts,
    isEphemeral,
  });
};

/**
 * Obtiene el nombre del municipio desde su ID buscando en todos los departamentos.
 */
export const getMunicipalityNameById = (
  municipalityId: number | null | undefined,
  options: GetMunicipalityNameOptions
): string => {
  if (!municipalityId) return '';

  for (const [, municipalities] of options.municipalitiesMap.entries()) {
    const municipality = municipalities.find((m) => m.id === municipalityId);
    if (municipality) {
      return municipality.name;
    }
  }
  return '';
};

/**
 * Construye el header de un vehículo con sus datos básicos.
 */
export const buildVehicleHeader = (
  veh: Record<string, unknown>,
  options?: GetMunicipalityNameOptions
): VehicleHeaderData => {
  const meta = veh?.meta as Record<string, unknown> | undefined;
  const department = (meta?.department as string) ?? '';

  // Obtener municipio desde meta.city o desde municipalityId si está disponible
  let city = (meta?.city as string) ?? '';

  if (!city && veh?.municipalityId && options) {
    city = getMunicipalityNameById(veh.municipalityId as number, options);
  }

  const displacement = (meta?.cc as string) ?? (meta?.engine as string) ?? '';
  const image = (veh?.image as string) ?? undefined; // ✨ Obtener imagen del vehículo

  return {
    plate: (veh?.plate as string) ?? '',
    department,
    municipality: city,
    make: (meta?.make as string) ?? '',
    model: (meta?.year as string) ?? '',
    type: (meta?.kind as string) ?? '',
    displacement,
    image, // ✨ Incluir imagen en el header
  };
};

/**
 * Filtra vigencias que tienen deuda pendiente según el detalle del cache.
 */
const filterValiditiesWithDebt = (
  validitiesArray: string[] | undefined,
  hasDebts: boolean,
  cachedValidityEntry: ValidityCacheEntry | null
): string[] | undefined => {
  if (!validitiesArray || validitiesArray.length === 0 || !hasDebts || !cachedValidityEntry) {
    return validitiesArray;
  }

  const validitiesWithDebt = validitiesArray.filter((year) => {
    // Buscar en municipalInformation
    const municipalInfo = cachedValidityEntry.validities?.municipalInformation?.find(
      (info) => String(info.validity) === year
    );

    if (municipalInfo) {
      // Calcular total usando las propiedades de MunicipalInformationData
      const total =
        (municipalInfo.totalTransit ?? 0) + (municipalInfo.totalConsortium ?? 0) + (municipalInfo.transitSystem ?? 0);
      return total > 0;
    }

    // Buscar en departmentalInformation
    const deptInfo = cachedValidityEntry.validities?.departmentalInformation?.find(
      (info) => String(info.validity) === year
    );

    if (deptInfo) {
      // Usar las propiedades que existen en el tipo del cache
      const total = deptInfo.total ?? 0;
      const balanceToPay = deptInfo.balanceToPay ?? 0;
      return total > 0 || balanceToPay > 0;
    }

    // Si no se encuentra en ninguna, mantenerla (por seguridad)
    return true;
  });

  // Si la API dice que hay deudas pero no podemos mapearlas por año,
  // devolvemos la lista original para permitir el pago usando el total agregado.
  if (validitiesWithDebt.length === 0 && hasDebts) {
    return validitiesArray;
  }

  return validitiesWithDebt;
};

/**
 * Helper: Obtiene el ID del item de pago
 */
const getPaymentItemId = (
  isEphemeral: boolean,
  isTranMunicipalTitle: boolean,
  plate: string,
  department: string | undefined,
  title: string,
  vehicleId: string,
  validityId: string
): string => {
  if (isEphemeral && isTranMunicipalTitle) {
    return `vehicle:ephemeral:${plate?.toUpperCase()}:${department}:${title}`;
  }
  return `vehicle:${vehicleId}:${validityId}`;
};

/**
 * Helper: Extrae validitiesYears desde debtYears del cache
 */
const extractDebtYearsFromCache = (cachedValidityEntry: ValidityCacheEntry): string[] | undefined => {
  if (cachedValidityEntry.debtYears && cachedValidityEntry.debtYears.length > 0) {
    return cachedValidityEntry.debtYears
      .map((year) => String(year))
      .sort((a, b) => parseInt(b) - parseInt(a));
  }
  return undefined;
};

/**
 * Helper: Extrae validitiesYears desde municipalInformation del cache
 */
const extractYearsFromMunicipalInfo = (cachedValidityEntry: ValidityCacheEntry): string[] | undefined => {
  const municipalYears = (cachedValidityEntry.validities?.municipalInformation ?? [])
    .map((info) => String(info.validity))
    .filter((year: string | undefined) => !!year && year !== '0' && year !== 'undefined');

  if (municipalYears.length > 0) {
    return Array.from(new Set(municipalYears)).sort((a, b) => parseInt(b) - parseInt(a));
  }
  return undefined;
};

/**
 * Helper: Obtiene precio y validitiesYears desde el cache
 */
const getPriceAndYearsFromCache = (
  cachedValidityEntry: ValidityCacheEntry,
  hasDebts: boolean
): { price: number; validitiesYears: string[] | undefined } => {
  const price = cachedValidityEntry.totalAmount;
  let validitiesYears = extractDebtYearsFromCache(cachedValidityEntry);

  if (!validitiesYears) {
    validitiesYears = extractYearsFromMunicipalInfo(cachedValidityEntry);
  }

  validitiesYears = filterValiditiesWithDebt(validitiesYears, hasDebts, cachedValidityEntry);

  return { price, validitiesYears };
};

/**
 * Helper: Obtiene validitiesYears desde userVehicle (fallback)
 */
const getYearsFromUserVehicle = (userVehicle: UserVehicle): string[] | undefined => {
  const municipalDebts = userVehicle.debts.filter((debt) => debt.debtType === 'IMP_MUNICIPAL');

  if (municipalDebts.length === 0) {
    return undefined;
  }

  return municipalDebts
    .map((debt) => {
      if (debt.endDate) {
        const year = new Date(debt.endDate).getFullYear();
        return year ? String(year) : null;
      }
      return null;
    })
    .filter((year): year is string => year !== null)
    .sort((a, b) => parseInt(b) - parseInt(a));
};

/**
 * Helper: Verifica si el item debe mostrarse según las deudas
 */
const shouldShowPaymentItem = (hasDebts: boolean, price: number, validitiesYears: string[] | undefined): boolean => {
  if (!hasDebts) {
    return true;
  }

  // Si hay deudas pero el precio es 0, es Paz y Salvo → ocultar
  if (price === 0) {
    return false;
  }

  // Si hay deudas pero no hay validitiesYears y el precio es 0, ocultar
  if ((!validitiesYears || validitiesYears.length === 0) && price === 0) {
    return false;
  }

  return true;
};

/**
 * Helper: Construye un PaymentItemData desde una validez
 */
const buildPaymentItem = (
  validity: Record<string, unknown>,
  vehicleId: string,
  plate: string,
  department: string | undefined,
  isEphemeral: boolean,
  cachedValidityEntry: ValidityCacheEntry | null,
  hasDebts: boolean,
  userVehicle: UserVehicle | undefined,
  selected: Record<string, boolean>
): PaymentItemData | null => {
  const title = validity.title as string;
  const date = validity.date as string | undefined;
  const validityId = validity.id as string;

  const isTranMunicipal = (t: string) => t === 'Tran. Municipal';
  const isTranMunicipalTitle = isTranMunicipal(title);

  // En vehicle-payments solo se debe mostrar Tran. Municipal
  if (!isTranMunicipalTitle) {
    return null;
  }

  const { daysLeft } = computeDays(date);
  const id = getPaymentItemId(isEphemeral, isTranMunicipalTitle, plate, department, title, vehicleId, validityId);
  const showCheckbox = isTranMunicipal(title);

  let price = 0;
  let validitiesYears: string[] | undefined = undefined;

  if (cachedValidityEntry) {
    const result = getPriceAndYearsFromCache(cachedValidityEntry, hasDebts);
    price = result.price;
    validitiesYears = result.validitiesYears;
  } else if (isTranMunicipal(title) && userVehicle) {
    validitiesYears = getYearsFromUserVehicle(userVehicle);
    // price ya es 0 por defecto, no necesita asignación
  }

  if (!shouldShowPaymentItem(hasDebts, price, validitiesYears)) {
    return null;
  }

  const isSelected = showCheckbox ? selected[id] === true : false;

  return {
    id,
    name: title,
    price,
    status: 'selected' as const,
    isSelected,
    validity: date ?? undefined,
    daysRemaining: daysLeft ?? undefined,
    validities: validitiesYears,
    showCheckbox,
  };
};

/**
 * Construye los items de pago para un vehículo.
 */
export const buildPayments = (veh: Record<string, unknown>, options: BuildPaymentsOptions): PaymentItemData[] => {
  const { getUserVehicleById, loadingVehicles, ephemeralDebts, selected } = options;
  const meta = veh.meta as Record<string, unknown> | undefined;
  const validities = veh.validities as Array<Record<string, unknown>> | undefined;
  const vehicleId = veh.id as string;
  const plate = veh.plate as string;
  const department = meta?.department as string | undefined;

  const userVehicle = getUserVehicleById(vehicleId);
  const isTranMunicipal = (title: string) => title === 'Tran. Municipal';
  const vehicleKey = `${plate}-${department}`;

  // Detectar si es vehículo efímero
  const isEphemeral = vehicleId?.startsWith('ephemeral-');

  // Verificar si está cargando
  const isLoadingLocally = loadingVehicles.has(vehicleKey);
  const cacheKey = buildValidityCacheKey({
    plate,
    department,
    title: 'Tran. Municipal',
  });
  const hasPendingRequest = cacheKey ? getPendingRequest(cacheKey) !== null : false;

  // Helper: Verificar si hay caché para un vehículo (efímero o normal)
  const checkVehicleCache = (
    isEphemeralVehicle: boolean,
    vehicleCacheKey: string | null,
    vehiclePlate: string,
    vehicleDepartment: string | undefined,
    ephemeralDebtsMap: Map<string, ValidityCacheEntry>
  ): boolean => {
    if (!vehicleCacheKey) {
      return false;
    }

    if (isEphemeralVehicle) {
      const ephemeralKey = getEphemeralDebtKey(vehiclePlate, vehicleDepartment ?? '');
      return ephemeralDebtsMap.has(ephemeralKey);
    }

    return getCachedValidity(vehicleCacheKey) !== null;
  };

  // Para vehículos efímeros, verificar también en estado local
  const hasCache = checkVehicleCache(isEphemeral, cacheKey, plate, department, ephemeralDebts);

  const hasTranMunicipalValidity = (validities ?? []).some((v) => (v.title as string) === 'Tran. Municipal');

  // Mostrar loading si está cargando o tiene "Tran. Municipal" sin cache
  const _isLoading = isLoadingLocally || hasPendingRequest || (hasTranMunicipalValidity && !hasCache);

  // Obtener entrada de cache para verificar si hay deudas
  const cachedValidityEntry = getCachedValidityEntry(plate, department, 'Tran. Municipal', ephemeralDebts, isEphemeral);

  const hasDebts = cachedValidityEntry?.hasDebts ?? false;

  return (validities ?? [])
    .map((v) =>
      buildPaymentItem(
        v,
        vehicleId,
        plate,
        department,
        isEphemeral,
        cachedValidityEntry,
        hasDebts,
        userVehicle,
        selected
      )
    )
    .filter((item): item is PaymentItemData => item !== null);
};

