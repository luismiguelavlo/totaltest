'use client';

/**
 * Skeleton loading component for ValidityDetail
 *
 * Displays a loading state while validity data is being fetched.
 *
 * @module ValidityDetailSkeleton
 * @since 1.0.0
 */

import React from 'react';
import CardValidities from '../../../card-validities/CardValidities';
import styles from '../../ValidityDetail.module.scss';
import type { ValidityDetailSkeletonProps } from '@/types/validity-detail.types';

/**
 * Skeleton component for ValidityDetail loading state
 *
 * @param props - Component props
 * @returns Skeleton loading UI
 *
 * @example
 * ```tsx
 * {isLoading ? (
 *   <ValidityDetailSkeleton />
 * ) : (
 *   <ValidityDetailContent {...contentProps} />
 * )}
 * ```
 */
export const ValidityDetailSkeleton: React.FC<ValidityDetailSkeletonProps> = ({
  className,
}) => {
  return (
    <CardValidities className={className}>
      {/* Skeleton del header */}
      <div className={styles.skeletonHeader} />

      {/* Skeleton de los detalles de la entidad */}
      <div className={styles.skeletonEntityDetails}>
        <div className={styles.skeletonDetailItem}>
          <div className={styles.skeletonDetailValue} />
          <div className={styles.skeletonDetailValue} />
        </div>
        <div className={styles.skeletonDetailItem}>
          <div className={styles.skeletonDetailValue} />
          <div className={styles.skeletonDetailValue} />
        </div>
        <div className={styles.skeletonDetailItem}>
          <div className={styles.skeletonDetailValue} />
          <div className={styles.skeletonDetailValue} />
        </div>
      </div>

      {/* Skeleton de la validez */}
      <CardValidities.Validities variant="fullWidth">
        <div className={styles.skeletonValidityItem} />
      </CardValidities.Validities>
    </CardValidities>
  );
};

export default ValidityDetailSkeleton;

