'use client';

/**
 * ValidityDetail Component
 *
 * Displays detailed information about a vehicle or property validity,
 * including the indicator, entity information, and action buttons.
 *
 * This component has been refactored to follow Clean Architecture principles:
 * - Business logic extracted to custom hooks
 * - UI split into reusable subcomponents
 * - Constants and types centralized
 *
 * @module ValidityDetail
 * @since 1.0.0
 * @refactored 2.0.0
 */

import React from 'react';
import { useRouter } from 'next/navigation';
import { Navbar } from '@/components/commons/navbar/Navbar';
import { useValidityDetail } from '@/hooks';
import { ValidityDetailContent } from './components/ValidityDetailContent';
import { ValidityDetailFooter } from './components/ValidityDetailFooter';
import AddValidityDateSheet from '@/app/(portal)/general/components/add-validity-date-sheet/AddValidityDateSheet';
import type { ValidityDetailProps } from '@/types/validity-detail.types';

/**
 * ValidityDetail component for displaying validity information
 *
 * @param props - Component props
 * @returns ValidityDetail UI
 *
 * @example
 * ```tsx
 * <ValidityDetail
 *   title="SOAT"
 *   entity="vehicle"
 *   vehicleHeader={{ plate: 'ABC123', image: '/img.png', type: 'car' }}
 *   validityDate="2025-12-31"
 * />
 * ```
 */
const ValidityDetail: React.FC<ValidityDetailProps> = ({
  title,
  entity: entityProp,
  vehicleHeader,
  propertyHeader,
  validityDate,
}) => {
  const router = useRouter();

  // Use the main orchestrator hook
  const {
    entity,
    entityId,
    validityId,
    cartItemId,
    actualValidityDate,
    actualVehicleData,
    actualPropertyData,
    status,
    daysLeft,
    indicatorProps,
    isLoadingValiditySearch,
    hasDebtsFromAPI,
    totalDebtAmount,
    validityDataForActions,
    displayDate,
    defaultPrice,
    isTranMunicipal,
    showModifyButton,
    openSheet,
    setOpenSheet,
    handleValidityDateConfirm,
    getRightIcon,
    getAmount,
  } = useValidityDetail({
    title,
    entity: entityProp,
    vehicleHeader,
    propertyHeader,
    validityDate,
  });

  return (
    <>
      {/* Navigation bar */}
      <Navbar
        showTitle={true}
        showButtonBack={true}
        showButtonRight={false}
        showShoppingCart={false}
        showMenu={false}
        showCalendar={false}
        showInfo={false}
        showRefresh={false}
        title={title}
        onBack={() => router.back()}
      />

      {/* Main content */}
      <div className="main-container">
        <ValidityDetailContent
          isLoading={isLoadingValiditySearch}
          title={title}
          displayDate={displayDate}
          status={status}
          entity={entity}
          indicatorProps={indicatorProps}
          rightIcon={getRightIcon()}
          amount={getAmount()}
          hasDebtsFromAPI={hasDebtsFromAPI}
          daysLeft={daysLeft}
          entityId={entityId}
          vehicleData={actualVehicleData}
          propertyData={actualPropertyData}
          vehicleHeader={vehicleHeader}
          propertyHeader={propertyHeader}
        />

        {/* Footer with actions */}
        <ValidityDetailFooter
          entity={entity}
          title={title}
          isTranMunicipal={isTranMunicipal}
          hasDebtsFromAPI={hasDebtsFromAPI}
          validityDataForActions={validityDataForActions}
          cartItemId={cartItemId}
          totalDebtAmount={totalDebtAmount}
          defaultPrice={defaultPrice}
          entityId={entityId}
          validityId={validityId}
          actualValidityDate={actualValidityDate}
          onModifyClick={() => setOpenSheet(true)}
          showModifyButton={showModifyButton}
        />
      </div>

      {/* Modal for adding/modifying validity date */}
      <AddValidityDateSheet
        open={openSheet}
        onClose={() => setOpenSheet(false)}
        entity={entity}
        entityId={entityId}
        validityId={validityId}
        defaultDate={actualValidityDate}
        title={title}
        vehiclePlate={entity === 'vehicle' && vehicleHeader ? vehicleHeader.plate : undefined}
        onConfirm={handleValidityDateConfirm}
      />
    </>
  );
};

export default ValidityDetail;
