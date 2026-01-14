"use client";

import React, { useCallback } from "react";
import { usePQRRedux, useSupportNavigation } from "@/hooks";
import SupportPage from "../ui/SupportPage";

// ===== COMPONENT =====
const InProgressPage: React.FC = () => {
  const { inProgressPQRs } = usePQRRedux();
  const { navigateBack, navigateToPQRDetail } = useSupportNavigation();

  const handlePQRClick = useCallback((pqrId: string): void => {
    navigateToPQRDetail(pqrId);
  }, [navigateToPQRDetail]);

  const handleBack = useCallback(() => {
    navigateBack("in-progress");
  }, [navigateBack]);

  const handleKeyDown = useCallback((event: React.KeyboardEvent<HTMLElement>, pqrId: string) => {
    navigateToPQRDetail(pqrId);
  }, [navigateToPQRDetail]);

  return (
    <SupportPage>
      <SupportPage.Header>
        <SupportPage.Title 
          title="En proceso" 
          showBackButton={true}
          onBack={handleBack}
        />
      </SupportPage.Header>
      <SupportPage.Content>
        <SupportPage.PQRList
          pqrs={inProgressPQRs}
          onPQRClick={handlePQRClick}
          onKeyDown={handleKeyDown}
        >
          <SupportPage.Icon variant="in-progress" size="large" />
        </SupportPage.PQRList>
      </SupportPage.Content>
    </SupportPage>
  );
};

InProgressPage.displayName = "InProgressPage";

export default InProgressPage;
