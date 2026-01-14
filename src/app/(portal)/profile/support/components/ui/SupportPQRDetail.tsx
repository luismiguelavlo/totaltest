"use client";

import React from "react";
import { PQR } from "@/app/lib/types";
import { PQRDetail } from "./components/PQRDetail";

// ===== TYPES =====
interface SupportPQRDetailProps {
  pqr: PQR;
  onFinalizePQR?: (pqrId: string) => void;
  onKeyDown?: (event: React.KeyboardEvent<HTMLElement>, pqrId: string) => void;
  isReadOnly?: boolean;
  children?: React.ReactNode;
  className?: string;
}

// ===== COMPONENT =====
const SupportPQRDetail: React.FC<SupportPQRDetailProps> = React.memo(({
  pqr,
  onFinalizePQR,
  onKeyDown,
  isReadOnly = false,
  children,
  className = ""
}) => {
  return (
    <PQRDetail
      pqr={pqr}
      onFinalizePQR={onFinalizePQR}
      onKeyDown={onKeyDown ?? (() => {})}
      isReadOnly={isReadOnly}
    >
      {children}
    </PQRDetail>
  );
});

SupportPQRDetail.displayName = "SupportPQRDetail";

export default SupportPQRDetail;
