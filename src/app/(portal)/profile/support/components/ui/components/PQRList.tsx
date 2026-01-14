import React from "react";
import { PQR } from "@/app/lib/types";
import { PQRCard } from "./PQRCard";
import styles from "../SupportPage.module.scss";

// ===== PROPS =====
interface PQRListProps {
  pqrs: PQR[];
  onPQRClick: (pqrId: string) => void;
  onKeyDown: (event: React.KeyboardEvent<HTMLElement>, pqrId: string) => void;
  iconComponent?: React.ReactNode;
}

// ===== COMPONENT =====
export const PQRList: React.FC<PQRListProps> = React.memo(({
  pqrs,
  onPQRClick,
  onKeyDown,
  iconComponent,
}) => {
  return (
    <div className={styles.cardsContainer}>
      {pqrs.map((pqr) => (
        <PQRCard
          key={pqr.id}
          pqr={pqr}
          onPQRClick={onPQRClick}
          onKeyDown={onKeyDown}
          iconComponent={iconComponent}
        />
      ))}
    </div>
  );
});

PQRList.displayName = "PQRList";
