"use client";

import React, { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import ErrorBoundary from "@/components/commons/Boundary/ErrorBoundary";
import { logger } from "@/utils/logger";
import { MainPage, InProgressPage, SolvedPage, PQRDetailPage } from "./components/pages";

// ===== TYPES =====
type SupportMode = "main" | "in-progress" | "solved" | "pqr-detail" | "guest";

// ✅ Loading component
const LoadingSpinner = () => (
  <div className="flex justify-center items-center h-64">
    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cyan-500"></div>
  </div>
);

// ===== COMPONENT =====
const SupportPageComponent: React.FC = () => {
  const searchParams = useSearchParams();
  const mode = (searchParams.get("mode") as SupportMode) ?? "main";

  return (
    <ErrorBoundary
      onError={(error, errorInfo) => {
        // El ErrorBoundary ya maneja el logging y Sentry automáticamente
        // Este callback es para logging adicional específico de esta página
        logger.error("Error en SupportPage", error, {
          component: "SupportPage",
          action: "render",
          additionalData: { errorInfo, mode }
        });
      }}
    >
      <Suspense fallback={<LoadingSpinner />}>
        {(mode === "main" || mode === "guest") && <MainPage />}
        {mode === "in-progress" && <InProgressPage />}
        {mode === "solved" && <SolvedPage />}
        {mode === "pqr-detail" && <PQRDetailPage />}
      </Suspense>
    </ErrorBoundary>
  );
};

export default SupportPageComponent;