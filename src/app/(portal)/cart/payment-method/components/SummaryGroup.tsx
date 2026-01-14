import React from "react";
import styles from "../page.module.scss";

interface Item {
  id: string;
  name: string;
  price: number;
  plate?: string; // ✨ Agregar placa opcional
}

interface SummaryGroupProps {
  title: string;
  items: Item[];
  extras?: { label: string; amount: number }[];
}

const formatPrice = (price: number) =>
  new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    minimumFractionDigits: 0,
  }).format(price);

export const SummaryGroup: React.FC<SummaryGroupProps> = ({ title, items, extras = [] }) => {
  if (items.length === 0 && extras.length === 0) return null;

  // Calcular total de items y extras
  const itemsTotal = items.reduce((sum, item) => sum + item.price, 0);
  const extrasTotal = extras.reduce((sum, ex) => sum + ex.amount, 0);
  const total = itemsTotal + extrasTotal;

  return (
    <>
      <div className={styles.groupTitle}>{title}</div>
      <div className={styles.summaryCard}>
        {items.map((item) => {
          // ✨ Mostrar placa al lado de "Tran. Municipal" si está disponible
          const isTranMunicipal = item.name === "Tran. Municipal";
          const displayName = isTranMunicipal && item.plate
            ? `${item.name} - ${item.plate}`
            : item.name;

          return (
            <div key={item.id} className={styles.summaryRow}>
              <div className={styles.summaryName}>{displayName}</div>
              <div className={styles.summaryValue}>{formatPrice(item.price)}</div>
            </div>
          );
        })}
        {extras.map((ex) => {
          const isDiscount = ex.label.toLowerCase().includes("descuento");
          return (
            <div key={ex.label} className={styles.summaryRow}>
              <div className={`${styles.summaryName} ${isDiscount ? styles.summaryDiscountText : ""}`}>{ex.label}</div>
              <div className={`${styles.summaryValue} ${isDiscount ? styles.summaryDiscountText : ""}`}>{formatPrice(ex.amount)}</div>
            </div>
          );
        })}
        <div className={`${styles.summaryRow} ${styles.summaryTotalRow}`}>
          <div className={styles.summaryTotalName}>Total</div>
          <div className={styles.summaryTotalValue}>{formatPrice(total)}</div>
        </div>
      </div>
    </>
  );
};


