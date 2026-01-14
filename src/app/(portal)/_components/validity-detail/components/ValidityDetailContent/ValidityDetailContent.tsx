'use client';

/**
 * Content component for ValidityDetail
 *
 * Displays the indicator and validity card information.
 *
 * @module ValidityDetailContent
 * @since 1.0.0
 */

import React from 'react';
import Indicator from '../../../card-validities/indicator/Indicator';
import CardValidities from '../../../card-validities/CardValidities';
import { ValidityDetailHeader } from '../ValidityDetailHeader';
import { ValidityDetailSkeleton } from '../ValidityDetailSkeleton';
import styles from '../../ValidityDetail.module.scss';
import type { VehicleData, PropertyData } from '@/types/validity.types';
import type {
  IndicatorConfig,
  ValidityEntityType,
  ValidityStatus,
  VehicleHeaderLite,
  PropertyHeaderLite,
} from '@/types/validity-detail.types';

/**
 * Props for ValidityDetailContent component
 */
export interface ValidityDetailContentProps {
  /** Whether content is loading */
  isLoading: boolean;
  /** Validity title */
  title: string;
  /** Display date string */
  displayDate: string;
  /** Current validity status */
  status: ValidityStatus;
  /** Entity type */
  entity: ValidityEntityType;
  /** Indicator configuration */
  indicatorProps: IndicatorConfig;
  /** Right icon to display */
  rightIcon: 'exclamation' | 'check' | null;
  /** Amount to display */
  amount: number | null;
  /** Whether there are debts from API */
  hasDebtsFromAPI: boolean;
  /** Days left until expiration */
  daysLeft: number | null;
  /** Entity ID */
  entityId: string;
  /** Actual vehicle data */
  vehicleData: VehicleData | null;
  /** Actual property data */
  propertyData: PropertyData | null;
  /** Vehicle header from props (fallback) */
  vehicleHeader?: VehicleHeaderLite;
  /** Property header from props (fallback) */
  propertyHeader?: PropertyHeaderLite;
}

/**
 * Content component that displays indicator and validity information
 *
 * @param props - Component props
 * @returns Content with indicator and validity card
 *
 * @example
 * ```tsx
 * <ValidityDetailContent
 *   isLoading={false}
 *   title="SOAT"
 *   displayDate="2025-12-31"
 *   status="active"
 *   entity="vehicle"
 *   indicatorProps={indicatorProps}
 *   rightIcon="check"
 *   amount={125800}
 *   hasDebtsFromAPI={false}
 *   daysLeft={180}
 *   entityId="123"
 *   vehicleData={vehicleData}
 *   propertyData={null}
 * />
 * ```
 */
export const ValidityDetailContent: React.FC<ValidityDetailContentProps> = ({
  isLoading,
  title,
  displayDate,
  status,
  entity,
  indicatorProps,
  rightIcon,
  amount,
  hasDebtsFromAPI,
  daysLeft,
  entityId,
  vehicleData,
  propertyData,
  vehicleHeader,
  propertyHeader,
}) => {
  return (
    <div className={styles.content}>
      {/* Indicator */}
      <div className={styles.indicatorBox}>
        <Indicator size={200} {...indicatorProps} />
      </div>

      {/* Card with entity info and validity */}
      {isLoading ? (
        <ValidityDetailSkeleton />
      ) : (
        <CardValidities>
          <ValidityDetailHeader
            entity={entity}
            vehicleData={vehicleData}
            propertyData={propertyData}
            vehicleHeader={vehicleHeader}
            propertyHeader={propertyHeader}
            entityId={entityId}
          />
          <CardValidities.Validities variant="fullWidth">
            <CardValidities.Validities.Validity
              title={title}
              date={displayDate}
              status={status}
              type={entity === 'property' ? 'property' : 'vehicle'}
              rightIcon={rightIcon}
              amount={amount}
              selectable={hasDebtsFromAPI}
              selected={hasDebtsFromAPI}
              hidePaymentWhenChecked={!hasDebtsFromAPI}
              daysOverride={daysLeft ?? undefined}
              showAllYears={true}
            />
          </CardValidities.Validities>
        </CardValidities>
      )}
    </div>
  );
};

export default ValidityDetailContent;

