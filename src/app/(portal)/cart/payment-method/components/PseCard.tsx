"use client";

import React from "react";
import { Card } from "primereact/card";
import { useSelector } from "react-redux";
import { RootState } from "@/store";
import styles from "../page.module.scss";

interface PseCardProps {
  onChange?: () => void;
}

export const PseCard: React.FC<PseCardProps> = ({ onChange }) => {
  const selectedPaymentMethod = useSelector((state: RootState) => state.cartSummary.selectedPaymentMethod);

  return (
    <Card className={styles.pseCard}>
      <div className={styles.pseLeft}>
        <img 
          src={selectedPaymentMethod?.icon ?? "/imgs/pse-seeklogo 3.svg"} 
          alt={selectedPaymentMethod?.name ?? "PSE"} 
          className={styles.pseLogo} 
        />
        <span className={styles.pseText}>{selectedPaymentMethod?.name ?? "PSE"}</span>
      </div>
    </Card>
  );
};


