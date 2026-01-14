"use client";

import React from "react";
import { PQR } from "@/app/lib/types";
import { PQRList } from "./components/PQRList";

// ===== TYPES =====
interface SupportPQRListProps {
  pqrs: PQR[];
  onPQRClick: (pqrId: string) => void;
  onKeyDown: (event: React.KeyboardEvent<HTMLElement>, pqrId: string) => void;
  children?: React.ReactNode;
  className?: string;
}

// ===== COMPONENT =====
const SupportPQRList: React.FC<SupportPQRListProps> = React.memo(({
  pqrs,
  onPQRClick,
  onKeyDown,
  children,
  className = ""
}) => {
  return (
    <PQRList
      pqrs={pqrs}
      onPQRClick={onPQRClick}
      onKeyDown={onKeyDown}
      iconComponent={children}
    />
  );
});

SupportPQRList.displayName = "SupportPQRList";

export default SupportPQRList;
