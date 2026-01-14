/**
 * Hook for managing validity debt search operations
 *
 * This hook encapsulates all logic related to searching for transit debts,
 * managing cache, and processing search results.
 *
 * @module useValidityDebtSearch
 * @since 1.0.0
 */

import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { searchTransitDebtAction } from '@/actions/transit/search-transit-debt.action';
import { getDepartamentalInformation } from '@/helpers/departamental-information';
import { mapTransitDebtToMunicipalInformation } from '@/utils/transit-debt.mapper';
import {
  buildValidityCacheKey,
  getCachedValidity,
  cancelPendingRequest,
  setCachedValidity,
  type ValidityCacheEntry,
} from '@/utils/validityCache';
import {
  extractValidityYears,
  formatDisplayDate,
  hasRealDebt,
  isTranMunicipalTitle,
} from '@/utils/validities';
import type { VehicleData } from '@/types/validity.types';
import type {
  ValidityDataState,
  ValidityDataForActions,
  ValidityDataRef,
  UseValidityDebtSearchReturn,
  DepartmentInfoExtended,
  VehicleHeaderLite,
} from '@/types/validity-detail.types';

/**
 * Props for the useValidityDebtSearch hook
 */
interface UseValidityDebtSearchProps {
  /** Validity title */
  title: string;
  /** Entity type */
  entity: string;
  /** Validity ID (used to reset state on change) */
  validityId: string;
  /** Actual vehicle data from API */
  actualVehicleData: VehicleData | null;
  /** Vehicle header from props (fallback) */
  vehicleHeader?: VehicleHeaderLite;
  /** Actual validity date */
  actualValidityDate: string | undefined;
}

/**
 * Checks if an error is a cancellation error
 */
const isCancelError = (error: unknown): boolean => {
  const message = (error as Error)?.message ?? '';
  return (
    message.includes('cancelada') ||
    message.includes('cancel') ||
    message.includes('abort') ||
    message.includes('ERR_CANCELED')
  );
};

/**
 * Hook for managing validity debt search operations
 *
 * @param props - Hook configuration props
 * @returns Debt search state and data
 *
 * @example
 * ```typescript
 * const {
 *   validityData,
 *   isLoading,
 *   hasDebtsFromAPI,
 *   totalDebtAmount,
 *   validityYears,
 *   validityDataForActions,
 *   displayDate,
 * } = useValidityDebtSearch({
 *   title: 'Tran. Municipal',
 *   entity: 'vehicle',
 *   validityId: '123',
 *   actualVehicleData: vehicleData,
 *   actualValidityDate: '2025-12-31',
 * });
 * ```
 */
export const useValidityDebtSearch = ({
  title,
  entity,
  validityId,
  actualVehicleData,
  vehicleHeader,
  actualValidityDate,
}: UseValidityDebtSearchProps): UseValidityDebtSearchReturn => {
  const isTranMunicipal = isTranMunicipalTitle(title);

  // State for validity data
  const [validityData, setValidityData] = useState<ValidityDataState | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Refs for tracking search state
  const validityDataRef = useRef<ValidityDataRef>({
    validities: null,
    deptInfo: null,
    plate: null,
    department: null,
  });
  const hasSearchedRef = useRef(false);
  const currentSearchIdRef = useRef<string | null>(null);
  const isSearchInProgressRef = useRef(false);

  // Build cache key
  const validityCacheKey = useMemo(
    () =>
      buildValidityCacheKey({
        plate: entity === 'vehicle' ? actualVehicleData?.plate : vehicleHeader?.plate,
        department:
          entity === 'vehicle'
            ? actualVehicleData?.meta?.department
            : vehicleHeader?.meta?.department,
        title,
      }),
    [entity, actualVehicleData?.plate, actualVehicleData?.meta?.department, vehicleHeader?.plate, vehicleHeader?.meta?.department, title]
  );

  // Get cached entry
  const cachedValidityEntry = useMemo(
    () => getCachedValidity(validityCacheKey),
    [validityCacheKey]
  );

  // Effective validity data (from state or cache)
  const effectiveValidityData = useMemo(
    () =>
      validityData ??
      (cachedValidityEntry
        ? { totalAmount: cachedValidityEntry.totalAmount, hasDebts: cachedValidityEntry.hasDebts }
        : null),
    [validityData, cachedValidityEntry]
  );

  // Determine if there are debts from API
  const hasDebtsFromAPI = useMemo(
    () => isTranMunicipal && hasRealDebt(effectiveValidityData),
    [isTranMunicipal, effectiveValidityData]
  );

  // Total debt amount
  const totalDebtAmount = useMemo(
    () => (hasDebtsFromAPI && effectiveValidityData ? effectiveValidityData.totalAmount : null),
    [hasDebtsFromAPI, effectiveValidityData]
  );

  // Validity data for actions
  const validityDataForActions: ValidityDataForActions | null = useMemo(() => {
    if (validityDataRef.current.validities && validityDataRef.current.deptInfo) {
      return {
        validities: validityDataRef.current.validities,
        deptInfo: validityDataRef.current.deptInfo,
        plate: validityDataRef.current.plate,
        department: validityDataRef.current.department,
      };
    }

    if (cachedValidityEntry) {
      return {
        validities: cachedValidityEntry.validities,
        deptInfo: cachedValidityEntry.deptInfo,
        plate: cachedValidityEntry.plate,
        department: cachedValidityEntry.department,
      };
    }

    return null;
  }, [cachedValidityEntry, effectiveValidityData]);

  // Extract validity years
  const validityYears = useMemo(() => {
    if (!isTranMunicipal || !validityDataForActions?.validities?.municipalInformation) {
      return null;
    }
    return extractValidityYears(validityDataForActions.validities.municipalInformation);
  }, [isTranMunicipal, validityDataForActions]);

  // Format display date
  const displayDate = useMemo(
    () =>
      formatDisplayDate(
        isTranMunicipal,
        effectiveValidityData,
        validityYears,
        cachedValidityEntry?.debtYears,
        actualValidityDate
      ),
    [isTranMunicipal, effectiveValidityData, validityYears, cachedValidityEntry?.debtYears, actualValidityDate]
  );

  // Memoize department info
  const deptInfoMemoized: DepartmentInfoExtended | null = useMemo(() => {
    const department = actualVehicleData?.meta?.department;
    if (!department) {
      return null;
    }
    return getDepartamentalInformation(department.toLowerCase());
  }, [actualVehicleData?.meta?.department]);

  // Memoize API call params
  const apiCallParams = useMemo(() => {
    const isVehicle = entity === 'vehicle';
    const hasPlate = actualVehicleData?.plate;
    const hasDepartment = actualVehicleData?.meta?.department;
    const city = actualVehicleData?.meta?.city?.toLowerCase() ?? '';

    if (!isTranMunicipal || !isVehicle || !hasPlate || !hasDepartment || !deptInfoMemoized || !city) {
      return null;
    }

    return {
      plate: hasPlate,
      department: hasDepartment,
      municipio: city,
      idParametro: deptInfoMemoized.idParametro,
      idClient: `${deptInfoMemoized.id_client_iuva}`,
    };
  }, [title, entity, actualVehicleData?.plate, actualVehicleData?.meta?.department, actualVehicleData?.meta?.city, deptInfoMemoized, isTranMunicipal]);

  // Process debt search result
  const processDebtSearchResult = useCallback(
    (transitDebt: unknown) => {
      const debt = transitDebt as { totalAmount?: number; totalDebts?: number };
      const totalAmount = debt?.totalAmount ?? 0;

      // Map municipal information from transit response
      const municipalInformation = mapTransitDebtToMunicipalInformation(transitDebt as Parameters<typeof mapTransitDebtToMunicipalInformation>[0]);

      // Extract validity years for robust debt detection
      const debtYears = municipalInformation
        .map((m) => {
          const year = Number.parseInt(String(m.validity), 10);
          return Number.isNaN(year) ? null : year;
        })
        .filter((year): year is number => year !== null && year > 1900 && year < 2100)
        .sort((a, b) => b - a);

      // Determine if there really are debts
      const hasDebts =
        (debt?.totalDebts ?? 0) > 0 || debtYears.length > 0 || totalAmount > 0;

      // Update minimal state for the rest of the component
      setValidityData({
        totalAmount,
        hasDebts,
      });

      // If we don't have department info or plate/department data, we can't build complete entry
      if (!deptInfoMemoized || !apiCallParams?.plate || !apiCallParams?.department) {
        return;
      }

      // Build cache entry and local reference for PayActions
      const cacheEntry: ValidityCacheEntry = {
        validities: {
          departmentalInformation: [],
          municipalInformation,
        },
        deptInfo: {
          idParametro: deptInfoMemoized.idParametro,
          id_client_sci: deptInfoMemoized.id_client_sci,
          name: deptInfoMemoized.name,
        },
        plate: apiCallParams.plate,
        department: apiCallParams.department,
        totalAmount,
        hasDebts,
        cachedAt: Date.now(),
        debtYears: debtYears.length > 0 ? debtYears : undefined,
      };

      // Save to cache for reuse in other flows
      if (validityCacheKey) {
        setCachedValidity(validityCacheKey, cacheEntry);
      }

      // Update ref used by validityDataForActions
      validityDataRef.current = {
        validities: cacheEntry.validities,
        deptInfo: cacheEntry.deptInfo,
        plate: cacheEntry.plate,
        department: cacheEntry.department,
      };
    },
    [deptInfoMemoized, apiCallParams, validityCacheKey]
  );

  // Update ref from cache entry
  useEffect(() => {
    if (!cachedValidityEntry) {
      return;
    }
    validityDataRef.current = {
      validities: cachedValidityEntry.validities,
      deptInfo: cachedValidityEntry.deptInfo,
      plate: cachedValidityEntry.plate,
      department: cachedValidityEntry.department,
    };
    if (!validityData) {
      setValidityData({
        totalAmount: cachedValidityEntry.totalAmount,
        hasDebts: cachedValidityEntry.hasDebts,
      });
    }
  }, [cachedValidityEntry, validityData]);

  // Search for debt automatically when accessing "Tran. Municipal" for the first time
  useEffect(() => {
    if (!apiCallParams) {
      return;
    }

    if (hasSearchedRef.current || isSearchInProgressRef.current) {
      return;
    }

    hasSearchedRef.current = true;
    isSearchInProgressRef.current = true;
    setIsLoading(true);

    if (cachedValidityEntry) {
      isSearchInProgressRef.current = false;
      setIsLoading(false);
      return;
    }

    if (validityCacheKey) {
      cancelPendingRequest(validityCacheKey);
    }

    const searchId = `${apiCallParams.plate}-${apiCallParams.department}-${Date.now()}`;
    currentSearchIdRef.current = searchId;

    searchTransitDebtAction({
      plate: apiCallParams.plate,
      municipio: apiCallParams.municipio,
    })
      .then(async (result) => {
        if (currentSearchIdRef.current !== searchId) {
          return;
        }

        if (!result.success || !result.data) {
          throw new Error(result.error ?? 'Error al buscar valididades');
        }

        const transitDebt = result.data;

        if (currentSearchIdRef.current !== null && currentSearchIdRef.current !== searchId) {
          return;
        }

        processDebtSearchResult(transitDebt);
      })
      .catch((error) => {
        if (currentSearchIdRef.current !== searchId) {
          return;
        }

        if (isCancelError(error)) {
          return;
        }
      })
      .finally(() => {
        if (currentSearchIdRef.current === searchId || currentSearchIdRef.current === null) {
          isSearchInProgressRef.current = false;
          setIsLoading(false);
          if (currentSearchIdRef.current === searchId) {
            currentSearchIdRef.current = null;
          }
        }
      });

    return () => {
      // Cleanup: Don't cancel in-progress search, just mark it as no longer current
      // This allows the request to complete
    };
  }, [apiCallParams, validityCacheKey, cachedValidityEntry, processDebtSearchResult]);

  // Reset state when validityId changes
  useEffect(() => {
    hasSearchedRef.current = false;
    setValidityData(null);
  }, [validityId]);

  return {
    validityData: effectiveValidityData,
    isLoading,
    hasDebtsFromAPI,
    totalDebtAmount,
    validityYears,
    validityDataForActions,
    displayDate,
  };
};

export default useValidityDebtSearch;

