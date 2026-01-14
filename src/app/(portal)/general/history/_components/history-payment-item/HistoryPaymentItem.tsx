"use client";

import React, { useMemo } from "react";
import { useRouter } from "next/navigation";
import { PaymentInfo } from "@/app/(portal)/cart/_components/payment-info/PaymentInfo";
import styles from "./HistoryPaymentItem.module.scss";

interface Payment {
  id: string;
  name: string;
  validity?: string; 
  price: number;
  status: 'pending' | 'warning' | 'selected';
  daysRemaining?: number;
  validities?: string[];
}

interface HistoryPaymentItemProps {
  payment: Payment;
  entityType: 'vehicle' | 'property';
  entityId: string;
}

const HistoryPaymentItem: React.FC<HistoryPaymentItemProps> = React.memo(({ 
  payment,
  entityType,
  entityId
}) => {
  const router = useRouter();

  // Generar IDs únicos y estables para las keys del map
  const validityKeys = useMemo(
    () => payment.validities?.map((_, idx) => `validity-${payment.id}-${idx}-${payment.validities![idx]}`) ?? [],
    [payment.validities, payment.id]
  );

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation(); // Prevenir que el click se propague al card padre
    router.push(`/general/history/payment-detail?type=${entityType}&paymentId=${payment.id}&entityId=${entityId}`);
  };

  // Prevenir que el hover del card padre se active cuando el mouse está sobre el item
  const handleMouseEnter = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      e.stopPropagation();
      handleClick(e as unknown as React.MouseEvent<HTMLButtonElement>);
    }
  };

  return (
    <button 
      type="button"
      className={styles.paymentItem} 
      aria-label={`Ver detalles del pago ${payment.name}`}
      onClick={handleClick}
      onMouseEnter={handleMouseEnter}
      onKeyDown={handleKeyDown}
    >
      
      {/* Información del pago en el medio */}
      <div className={styles.middleSection}>
        {payment.validities ? (
          // Mostrar vigencias para Tran. Municipal
          <div className={styles.validities}>
            <h4 className={styles.serviceName}>{payment.name}</h4>
            {payment.validities.map((validity, index) => (
              <p key={validityKeys[index]} className={styles.validityText}>{validity}</p>
            ))}
          </div>
        ) : (
          // Mostrar PaymentInfo para Imp. Departamental
          <PaymentInfo 
            name={payment.name}
            validity={payment.validity}
          />
        )}
      </div>
      
      {/* Flecha a la derecha en lugar del precio */}
      <div className={styles.rightSection}>
        <div className={styles.arrowIcon}>
          <i className="pi pi-chevron-right" />
        </div>
      </div>
    </button>
  );
});

HistoryPaymentItem.displayName = "HistoryPaymentItem";

export { HistoryPaymentItem };
