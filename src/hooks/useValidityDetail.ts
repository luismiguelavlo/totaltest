/**
 * Main orchestrator hook for ValidityDetail component
 *
 * This hook combines all validity detail logic including entity data,
 * debt search, indicator calculations, and UI state management.
 *
 * @module useValidityDetail
 * @since 1.0.0
 */

import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import { useVehicles, useImmovables, usePropertyIcons, useUserVehicles } from '@/hooks';
import { useValidityIndicator } from './useValidityIndicator';
import { useValidityDebtSearch } from './useValidityDebtSearch';
import {
  computeDays,
  shouldShowCheck,
  getDefaultPrice,
  getIsPaid,
  createCartItemId,
  isTranMunicipalTitle,
  isImpDepartamentalTitle,
} from '@/utils/validities';
import {
  isModifiableValidity,
} from '@/config/validity-detail.constants';
import type { VehicleData, PropertyData, ValidityData } from '@/types/validity.types';
import type {
  ValidityDetailProps,
  ValidityEntityType,
  UseValidityDetailReturn,
} from '@/types/validity-detail.types';

/**
 * Gets actual property data from the real entity
 */
const getActualPropertyData = (
  entity: string,
  realEntity: unknown,
  getIcon: (id: string) => string | undefined,
  title: string
): PropertyData | null => {
  if (entity !== 'property' || !realEntity || !('reminders' in (realEntity as object))) {
    return null;
  }

  const immovable = realEntity as {
    id: string;
    name: string;
    reminders: Array<{
      id: string;
      dueDate?: Date | null;
      serviceType?: { name?: string };
    }>;
    department?: string;
    city?: string;
    address?: string;
  };

  return {
    id: immovable.id,
    propertyName: immovable.name,
    image: getIcon(immovable.id) ?? '/imgs/house_3d.png',
    validities: immovable.reminders.map((rem) => {
      // Helper: Calculate reminder status
      const calculateReminderStatus = (): 'expired' | 'active' | 'no-date' => {
        if (!rem.dueDate) {
          return 'no-date';
        }
        const dueDate = new Date(rem.dueDate);
        return dueDate.getTime() < Date.now() ? 'expired' : 'active';
      };

      return {
        id: rem.id,
        title: rem.serviceType?.name ?? title,
        date: rem.dueDate ? rem.dueDate.toISOString().slice(0, 10) : '',
        status: calculateReminderStatus(),
        type: 'property' as const,
        manual: false,
      };
    }),
    meta: {
      department: immovable.department,
      city: immovable.city,
      address: immovable.address,
    },
  };
};

/**
 * Gets actual vehicle data from the real entity
 */
const getActualVehicleData = (entity: string, realEntity: unknown): VehicleData | null => {
  if (entity !== 'vehicle' || !realEntity || !('validities' in (realEntity as object))) {
    return null;
  }

  const vehicle = realEntity as VehicleData;
  return {
    id: vehicle.id,
    plate: vehicle.plate,
    image: vehicle.image,
    type: vehicle.type,
    validities: vehicle.validities,
    meta: vehicle.meta,
  };
};

/**
 * Main orchestrator hook for ValidityDetail component
 *
 * @param props - ValidityDetail component props
 * @returns All state and functions needed by ValidityDetail
 *
 * @example
 * ```typescript
 * const {
 *   entity,
 *   status,
 *   indicatorProps,
 *   hasDebtsFromAPI,
 *   displayDate,
 *   openSheet,
 *   setOpenSheet,
 *   handleValidityDateConfirm,
 *   getRightIcon,
 *   getAmount,
 * } = useValidityDetail({
 *   title: 'SOAT',
 *   entity: 'vehicle',
 *   vehicleHeader: { plate: 'ABC123', image: '/img.png', type: 'car' },
 *   validityDate: '2025-12-31',
 * });
 * ```
 */
export const useValidityDetail = ({
  title,
  entity: entityProp,
  vehicleHeader,
  propertyHeader,
  validityDate,
}: ValidityDetailProps): UseValidityDetailReturn => {
  const search = useSearchParams();
  
  // Extract URL params
  const entity = (
    entityProp ?? (search.get('entity') as ValidityEntityType) ?? 'vehicle'
  ).toLowerCase() as ValidityEntityType;
  const entityId = search.get('id') ?? '';
  const validityId = search.get('validityId') ?? '';
  const cartItemId = createCartItemId(entity, entityId, validityId);

  // Get entity hooks
  const { vehicles } = useVehicles();
  const { items: immovables, fetch: fetchImmovables } = useImmovables();
  const { getIcon } = usePropertyIcons();
  const { refetch: refetchUserVehicles } = useUserVehicles();

  // Modal state
  const [openSheet, setOpenSheet] = useState(false);
  const hasOpenedModalRef = useRef(false);
  const hasFetchedImmovablesRef = useRef(false);

  // Computed flags
  const isTranMunicipal = isTranMunicipalTitle(title);
  const isImpDepartamental = isImpDepartamentalTitle(title);

  // Get real entity data (memoized to update when immovables/vehicles change)
  const realEntity = useMemo(() => {
    return entity === 'property'
      ? immovables.find((imm) => imm.id === entityId)
      : vehicles.find((veh) => veh.id === entityId);
  }, [entity, entityId, immovables, vehicles]);

  // Get real validity (memoized to update when realEntity changes)
  const realValidity = useMemo((): ValidityData | undefined => {
    if (!realEntity) return undefined;

    // Helper: Find property validity
    const findPropertyValidity = () => {
      if (!('reminders' in (realEntity as object))) {
        return undefined;
      }
      const reminders = (realEntity as { reminders: Array<{ id: string }> }).reminders;
      return reminders.find((rem) => rem.id === validityId) as ValidityData | undefined;
    };

    // Helper: Find vehicle validity
    const findVehicleValidity = () => {
      if (!('validities' in (realEntity as object))) {
        return undefined;
      }
      const validities = (realEntity as { validities: ValidityData[] }).validities;
      return validities.find((val) => val.id === validityId);
    };

    if (entity === 'property') {
      return findPropertyValidity();
    }

    return findVehicleValidity();
  }, [entity, validityId, realEntity]);

  // Get actual validity date: prioritize API data, then props (memoized for real-time updates)
  const actualValidityDate = useMemo(() => {
    if (
      entity === 'property' &&
      realValidity &&
      'dueDate' in realValidity &&
      (realValidity as { dueDate?: Date | string | null }).dueDate
    ) {
      const dueDate = (realValidity as { dueDate: Date | string | null }).dueDate;
      // Manejar tanto Date como string
      if (dueDate instanceof Date) {
        return dueDate.toISOString().slice(0, 10);
      } else if (typeof dueDate === 'string') {
        return dueDate;
      }
    }
    if (entity === 'vehicle' && realValidity && 'date' in realValidity) {
      return realValidity.date;
    }
    return validityDate ?? undefined;
  }, [entity, realValidity, validityDate]);

  // Get actual property data
  const actualPropertyData = useMemo(
    () => getActualPropertyData(entity, realEntity, getIcon, title),
    [entity, realEntity, getIcon, title]
  );

  // Get actual vehicle data
  const actualVehicleData = useMemo(
    () => getActualVehicleData(entity, realEntity),
    [entity, realEntity]
  );

  // Use debt search hook
  const {
    validityData,
    isLoading: isLoadingValiditySearch,
    hasDebtsFromAPI,
    totalDebtAmount,
    validityYears,
    validityDataForActions,
    displayDate,
  } = useValidityDebtSearch({
    title,
    entity,
    validityId,
    actualVehicleData,
    vehicleHeader,
    actualValidityDate,
  });

  // Use indicator hook
  const { indicatorProps, status, daysLeft, isPazYSalvo } = useValidityIndicator({
    actualValidityDate,
    title,
    entity,
    isTranMunicipal,
    hasDebtsFromAPI,
    effectiveValidityData: validityData,
    displayDate,
  });

  // Computed UI states
  const showExclamation = status === 'no-date';
  const isPaid = useMemo(() => getIsPaid(entity, realValidity), [entity, realValidity]);
  
  const daysInfo = actualValidityDate ? computeDays(actualValidityDate) : null;
  const isUpToDate = status === 'active' && daysInfo && daysInfo.daysLeft !== null && daysInfo.daysLeft >= 0;

  const showCheck = useMemo(
    () =>
      shouldShowCheck(
        Boolean(hasDebtsFromAPI),
        Boolean(isPaid),
        Boolean(isUpToDate),
        Boolean(isTranMunicipal),
        validityData
      ),
    [hasDebtsFromAPI, isPaid, isUpToDate, isTranMunicipal, validityData]
  );

  const defaultPrice = useMemo(
    () => getDefaultPrice(isTranMunicipal, totalDebtAmount),
    [isTranMunicipal, totalDebtAmount]
  );

  const showModifyButton = entity === 'property' || isModifiableValidity(title);

  // Helper: Get right icon for validity
  const getRightIcon = useCallback((): 'exclamation' | 'check' | null => {
    // When there are pending debts, don't show rightIcon so price and checkbox are shown
    if (hasDebtsFromAPI) {
      return null;
    }
    // When it's "Paz y Salvo", show green check
    if (isPazYSalvo) {
      return 'check';
    }
    if (showExclamation) {
      return 'exclamation';
    }
    if (showCheck) {
      return 'check';
    }
    return null;
  }, [hasDebtsFromAPI, isPazYSalvo, showExclamation, showCheck]);

  // Helper: Get amount for validity
  const getAmount = useCallback((): number | null => {
    // When there are pending debts, always show total amount
    if (hasDebtsFromAPI) {
      return totalDebtAmount;
    }
    if (showExclamation === true || isImpDepartamental === true) {
      return null;
    }
    return defaultPrice;
  }, [hasDebtsFromAPI, totalDebtAmount, showExclamation, isImpDepartamental, defaultPrice]);

  // Action: Handle validity date confirmation
  const handleValidityDateConfirm = useCallback(async (isoDate?: string) => {
    // ⚠️ IMPORTANTE: NO hacer refetch inmediatamente porque:
    // 1. El backend puede tener caché y devolver datos viejos
    // 2. El cambio local en Redux ya está hecho y es correcto
    // 3. El refetch sobrescribiría el cambio local con datos viejos de la API
    // 
    // En su lugar, confiamos en que:
    // - Redux ya tiene el cambio correcto (actualizado en AddValidityDateSheet)
    // - El backend procesará el cambio asíncronamente
    // - La próxima vez que se cargue la página o se haga un refetch manual, los datos estarán actualizados
    
    if (entity === 'property') {
      // Para propiedades, sí hacemos refetch porque el flujo es diferente
      await fetchImmovables();
    }
    // Para vehículos, NO hacemos refetch inmediato para evitar sobrescribir el cambio local
    // El cambio en Redux ya está hecho y es correcto
  }, [entity, fetchImmovables]);

  // Effect: Load properties on mount if needed (only once per entity)
  useEffect(() => {
    if (entity === 'property' && !hasFetchedImmovablesRef.current) {
      hasFetchedImmovablesRef.current = true;
      fetchImmovables();
    }
  }, [entity]); // eslint-disable-line react-hooks/exhaustive-deps

  // Effect: Auto-open modal when there's no date
  // ⚠️ IMPORTANTE: openSheet NO está en las dependencias para evitar que se ejecute
  // cuando el usuario cierra el modal manualmente. El efecto solo debe ejecutarse
  // cuando cambian las condiciones de apertura (status, actualValidityDate, etc.)
  useEffect(() => {
    // Check that there really is no date
    const hasNoDate =
      actualValidityDate === undefined ||
      actualValidityDate === null ||
      actualValidityDate.trim() === '';

    // Check that data is available
    const dataAvailable =
      entity === 'property'
        ? immovables.length > 0 || realEntity !== undefined
        : vehicles.length > 0 || realEntity !== undefined;

    // Only open if status is 'no-date', there really is no date, data is available,
    // modal is not open, and it hasn't been opened before for this validityId
    // Usamos una función para leer el estado actual de openSheet sin incluirlo en dependencias
    if (status === 'no-date' && hasNoDate && dataAvailable && !hasOpenedModalRef.current) {
      // Verificar el estado actual de openSheet usando una función de estado
      setOpenSheet((currentOpenSheet) => {
        // Solo abrir si no está ya abierto
        if (!currentOpenSheet) {
          hasOpenedModalRef.current = true;
          return true;
        }
        return currentOpenSheet;
      });
    }
  }, [status, actualValidityDate, entity, immovables, vehicles, realEntity, validityId]);

  // Effect: Reset modal ref when validityId changes
  useEffect(() => {
    hasOpenedModalRef.current = false;
  }, [validityId]);

  return {
    // Entity data
    entity,
    entityId,
    validityId,
    cartItemId,
    actualValidityDate,

    // Real entity data
    realEntity: realEntity as VehicleData | PropertyData | undefined,
    realValidity,
    actualVehicleData,
    actualPropertyData,

    // Status and indicator
    status,
    daysLeft,
    indicatorProps,
    isPazYSalvo,

    // Debt data
    validityData,
    isLoadingValiditySearch,
    hasDebtsFromAPI,
    totalDebtAmount,
    validityYears,
    validityDataForActions,
    displayDate,

    // UI state
    showExclamation,
    showCheck,
    isPaid,
    isUpToDate: Boolean(isUpToDate),
    defaultPrice,

    // Computed flags
    isTranMunicipal,
    isImpDepartamental,
    showModifyButton,

    // Modal state
    openSheet,
    setOpenSheet,

    // Actions
    handleValidityDateConfirm,

    // Helper functions
    getRightIcon,
    getAmount,
  };
};

export default useValidityDetail;

