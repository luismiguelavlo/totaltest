/**
 * Hook for managing validity indicator state and calculations
 *
 * This hook encapsulates all logic related to the validity indicator component,
 * including status calculation, color determination, and display values.
 *
 * @module useValidityIndicator
 * @since 1.0.0
 */

import { useMemo } from 'react';
import {
  computeDays,
  calculateValidityStatus,
  calculateIndicatorProps,
  isPazYSalvoStatus,
  calculateDaysToNextDecember31,
} from '@/utils/validities';
import type {
  IndicatorConfig,
  ValidityDataState,
  ValidityEntityType,
  ValidityStatus,
  UseValidityIndicatorReturn,
} from '@/types/validity-detail.types';

/**
 * Props for the useValidityIndicator hook
 */
interface UseValidityIndicatorProps {
  /** The validity date in YYYY-MM-DD format */
  actualValidityDate: string | undefined;
  /** The validity title (e.g., "SOAT", "Tran. Municipal") */
  title: string;
  /** The entity type */
  entity: ValidityEntityType;
  /** Whether this is a "Tran. Municipal" validity */
  isTranMunicipal: boolean;
  /** Whether there are debts from the API */
  hasDebtsFromAPI: boolean;
  /** Effective validity data from API or cache */
  effectiveValidityData: ValidityDataState | null;
  /** Formatted display date */
  displayDate: string;
}

/**
 * Hook for managing validity indicator state and calculations
 *
 * @param props - Hook configuration props
 * @returns Indicator configuration and status information
 *
 * @example
 * ```typescript
 * const {
 *   indicatorProps,
 *   status,
 *   daysLeft,
 *   isPazYSalvo,
 * } = useValidityIndicator({
 *   actualValidityDate: '2025-12-31',
 *   title: 'SOAT',
 *   entity: 'vehicle',
 *   isTranMunicipal: false,
 *   hasDebtsFromAPI: false,
 *   effectiveValidityData: null,
 *   displayDate: '2025-12-31',
 * });
 * ```
 */
export const useValidityIndicator = ({
  actualValidityDate,
  title,
  entity,
  isTranMunicipal,
  hasDebtsFromAPI,
  effectiveValidityData,
  displayDate,
}: UseValidityIndicatorProps): UseValidityIndicatorReturn => {
  // Calculate days from the validity date
  const { status: computedStatus, daysLeft } = useMemo(() => computeDays(actualValidityDate), [actualValidityDate]);

  // Determine if it's "Paz y Salvo" status
  const isPazYSalvo = useMemo(
    () => isPazYSalvoStatus(isTranMunicipal, effectiveValidityData, displayDate),
    [isTranMunicipal, effectiveValidityData, displayDate]
  );

  // Calculate final status considering alerts, debts, and special cases
  const status = useMemo((): ValidityStatus => {
    // If it's "Paz y Salvo", force 'active' status (green)
    if (isPazYSalvo) {
      return 'active';
    }

    const calculatedStatus = calculateValidityStatus(
      hasDebtsFromAPI,
      isTranMunicipal,
      effectiveValidityData,
      computedStatus,
      entity,
      title,
      daysLeft
    );

    return calculatedStatus as ValidityStatus;
  }, [isPazYSalvo, hasDebtsFromAPI, isTranMunicipal, effectiveValidityData, computedStatus, entity, title, daysLeft]);

  // Calculate days to next December 31 for "Paz y Salvo" status
  // Note: This value is calculated but not currently used in the return.
  // It's kept for potential future use in displaying days until next renewal.
  useMemo(() => {
    if (isTranMunicipal && isPazYSalvo) {
      return calculateDaysToNextDecember31();
    }
    return null;
  }, [isTranMunicipal, isPazYSalvo]);

  // Calculate indicator props
  const indicatorProps: IndicatorConfig = useMemo(
    () => calculateIndicatorProps(isTranMunicipal, hasDebtsFromAPI, isPazYSalvo, status, daysLeft),
    [isTranMunicipal, hasDebtsFromAPI, isPazYSalvo, status, daysLeft]
  );

  return {
    indicatorProps,
    status,
    daysLeft,
    isPazYSalvo,
  };
};

export default useValidityIndicator;
