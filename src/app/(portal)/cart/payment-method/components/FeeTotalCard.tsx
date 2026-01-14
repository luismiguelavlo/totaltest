import React from "react";
import styles from "../page.module.scss";

interface FeeTotalCardProps {
  fee: number;
  total: number;
}

const formatPrice = (price: number) =>
  new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    minimumFractionDigits: 0,
  }).format(price);

export const FeeTotalCard: React.FC<FeeTotalCardProps> = ({ fee, total }) => {
  return (
    <>
      <div className={styles.summaryCard}>
        <div className={styles.summaryRow}>
          <div className={styles.summaryName}>Tarifa de uso</div>
          <div className={styles.summaryValue}>{formatPrice(fee)}</div>
        </div>
      </div>
      <div className={styles.summaryCard}>
        <div className={styles.summaryRow}>
          <div className={styles.summaryTotalName}>TOTAL</div>
          <div className={styles.summaryTotalValue}>{formatPrice(total)}</div>
        </div>
      </div>
    </>
  );
};


