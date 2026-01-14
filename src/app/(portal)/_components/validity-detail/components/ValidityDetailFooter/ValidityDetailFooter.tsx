'use client';

/**
 * Footer component for ValidityDetail
 *
 * Displays action buttons (Pay, Add, Modify) based on validity state.
 *
 * @module ValidityDetailFooter
 * @since 1.0.0
 */

import React from 'react';
import PayActions from '@/app/(portal)/general/components/PayActions/PayActions';
import { mapMunicipalInformation } from '@/utils/validities';
import styles from '../../ValidityDetail.module.scss';
import type { ValidityDetailFooterProps } from '@/types/validity-detail.types';

/**
 * Footer component that displays action buttons
 *
 * @param props - Component props
 * @returns Footer with action buttons
 *
 * @example
 * ```tsx
 * <ValidityDetailFooter
 *   entity="vehicle"
 *   title="Tran. Municipal"
 *   isTranMunicipal={true}
 *   hasDebtsFromAPI={true}
 *   validityDataForActions={validityDataForActions}
 *   cartItemId="vehicle:123:456"
 *   totalDebtAmount={250000}
 *   defaultPrice={125800}
 *   entityId="123"
 *   validityId="456"
 *   actualValidityDate="2025-12-31"
 *   onModifyClick={() => setOpenSheet(true)}
 *   showModifyButton={true}
 * />
 * ```
 */
export const ValidityDetailFooter: React.FC<ValidityDetailFooterProps> = ({
  entity,
  title,
  isTranMunicipal,
  hasDebtsFromAPI,
  validityDataForActions,
  cartItemId,
  totalDebtAmount,
  defaultPrice,
  entityId,
  validityId,
  actualValidityDate,
  onModifyClick,
  showModifyButton,
}) => {
  // Show "Modificar" button for properties and modifiable validities
  if (showModifyButton) {
    return (
      <div className="buttons">
        <button
          type="button"
          className="p-button p-button-transparent"
          aria-label="Modificar fecha de vigencia"
          onClick={onModifyClick}
        >
          <span>Modificar</span>
        </button>
      </div>
    );
  }

  // Show payment actions for Tran. Municipal with debts
  if (isTranMunicipal && hasDebtsFromAPI && validityDataForActions?.deptInfo) {
    return (
      <div className={styles.footer}>
        <PayActions
          selectedItems={[
            {
              id: cartItemId,
              name: title,
              price: totalDebtAmount ?? defaultPrice,
              category: entity === 'vehicle' ? 'vehicle' : 'document',
              entityType: entity === 'vehicle' ? 'vehicle' : 'property',
              entityId,
              validityId,
              date: actualValidityDate ?? null,
              municipalInformation: mapMunicipalInformation(
                validityDataForActions.validities?.municipalInformation ?? []
              ),
              idParametro: validityDataForActions.deptInfo.idParametro,
              idCliente: validityDataForActions.deptInfo.id_client_sci,
              department: validityDataForActions.department ?? undefined,
              plate: validityDataForActions.plate ?? undefined,
            },
          ]}
          addLabel="Añadir"
          payLabel="Pagar"
        />
      </div>
    );
  }

  // Empty footer for other cases
  return <div className={styles.footer} />;
};

export default ValidityDetailFooter;

