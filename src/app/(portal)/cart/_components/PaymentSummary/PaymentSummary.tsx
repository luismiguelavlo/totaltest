"use client";

import React from "react";
import styles from "./PaymentSummary.module.scss";

interface PaymentSummaryProps {
  total: number;
  onPaymentMethod: () => void;
  hasItems?: boolean;
}

const PaymentSummary: React.FC<PaymentSummaryProps> = ({ 
  total, 
  onPaymentMethod,
  hasItems = true
}) => {
  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("es-CO", {
      style: "currency",
      currency: "COP",
      minimumFractionDigits: 0,
    }).format(price);
  };

  const isDisabled = !hasItems || total === 0;

  return (
    <div className={styles.paymentSummary}>
      <div className={styles.row}>
        <div className={styles.totalSection}>
          <h3 className={styles.totalLabel}>TOTAL</h3>
          <span className={styles.totalAmount}>{formatPrice(total)}</span>
        </div>
        
        <button 
          className={`p-button p-button-primary ${styles.button}`}
          onClick={onPaymentMethod}
          disabled={isDisabled}
          aria-label={isDisabled ? "No hay items en el carrito" : "Pagar"}
        >
          <span>Pagar</span>
        </button>
      </div>
    </div>
  );
};

export { PaymentSummary };