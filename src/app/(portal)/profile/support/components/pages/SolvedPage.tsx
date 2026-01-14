"use client";

import React, { useCallback } from "react";
import { usePQRRedux, useSupportNavigation } from "@/hooks";
import SupportPage from "../ui/SupportPage";

// ===== COMPONENT =====
const SolvedPage: React.FC = () => {
  const { solvedPQRs } = usePQRRedux();
  const { navigateBack, navigateToPQRDetail } = useSupportNavigation();

  const handlePQRClick = useCallback((pqrId: string): void => {
    navigateToPQRDetail(pqrId);
  }, [navigateToPQRDetail]);

  const handleBack = useCallback(() => {
    navigateBack("solved");
  }, [navigateBack]);

  const handleKeyDown = useCallback((event: React.KeyboardEvent<HTMLElement>, pqrId: string) => {
    navigateToPQRDetail(pqrId);
  }, [navigateToPQRDetail]);

  return (
    <SupportPage>
      <SupportPage.Header>
        <SupportPage.Title 
          title="Solucionadas" 
          showBackButton={true}
          onBack={handleBack}
        />
      </SupportPage.Header>
      <SupportPage.Content>
        <SupportPage.PQRList
          pqrs={solvedPQRs}
          onPQRClick={handlePQRClick}
          onKeyDown={handleKeyDown}
        >
          <SupportPage.Icon variant="solved" size="medium" />
        </SupportPage.PQRList>
      </SupportPage.Content>
    </SupportPage>
  );
};

SolvedPage.displayName = "SolvedPage";

export default SolvedPage;
