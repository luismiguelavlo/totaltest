import React from "react";
import { SupportItem } from "@/app/lib/types/support";
import styles from "../SupportPage.module.scss";

// ===== PROPS =====
interface SupportItemCardProps {
  item: SupportItem;
  onItemClick: (key: string) => void;
  onKeyDown?: (event: React.KeyboardEvent<HTMLElement>, key: string) => void;
  iconComponent?: React.ReactNode;
}

// ===== COMPONENT =====
export const SupportItemCard: React.FC<SupportItemCardProps> = React.memo(({
  item,
  onItemClick,
  onKeyDown,
  iconComponent,
}) => {
  const handleClick = (): void => {
    onItemClick(item.key);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLElement>): void => {
    onKeyDown?.(event, item.key);
  };

  return (
    <button
      type="button"
      className={styles.card}
      aria-label={item.label}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      style={{
        background: "none",
        border: "none",
        padding: 0,
        cursor: "pointer",
        width: "100%",
        textAlign: "left",
        display: "flex",
      }}
    >
      <div className={styles.iconCircle} 
      aria-hidden="true"
      style={{ backgroundColor: item.backgroundColor }}
      >
        {iconComponent}
      </div>
      <div className={styles.cardText}>{item.label}</div>
      <div className={styles.spacer} />
      <div className={styles.chevronContainer}>
        <i className={`pi pi-chevron-right ${styles.chevronIcon}`} />
      </div>
    </button>
  );
});

SupportItemCard.displayName = "SupportItemCard";
