"use client";

import React from "react";
import { SupportItem } from "@/app/lib/types/support";
import { SupportItemCard } from "./components/SupportItemCard";
import styles from "./SupportPage.module.scss";

// ===== TYPES =====
interface SupportSimpleListProps {
  items: SupportItem[];
  onItemClick: (key: string) => void;
  onKeyDown?: (event: React.KeyboardEvent<HTMLElement>, key: string) => void;
  children?: React.ReactNode;
  className?: string;
}

// ===== COMPONENT =====
const SupportSimpleList: React.FC<SupportSimpleListProps> = React.memo(({
  items,
  onItemClick,
  onKeyDown,
  children,
  className = ""
}) => {
  return (
    <div className={`${styles.cardsContainer} ${className}`}>
      {items.map((item, index) => (
        <SupportItemCard
          key={item.key}
          item={item}
          onItemClick={onItemClick}
          onKeyDown={onKeyDown}
          iconComponent={
            <i 
              className={item.icon} 
              style={{ color: item.iconColor }}
            />
          }
        />
      ))}
    </div>
  );
});

SupportSimpleList.displayName = "SupportSimpleList";

export default SupportSimpleList;
