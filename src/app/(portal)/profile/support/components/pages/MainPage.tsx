"use client";

import React, { useCallback } from "react";
import { SUPPORT_ITEMS } from "@/app/lib/constants/support";
import { useSupportNavigation, useAuth } from "@/hooks";
import SupportPage from "../ui/SupportPage";

// ===== TYPES =====
type SupportItemKey = "generate-new" | "ticket-search" | "in-progress" | "solved";

// ===== COMPONENT =====
const MainPage: React.FC = () => {
  const { navigateToItem, navigateBack } = useSupportNavigation();
  const { isGuestMode } = useAuth();

  // Items específicos para modo invitado
  const guestItems = [
    {
      key: "generate-new",
      label: "Generar Nueva",
      icon: "pi pi-plus-circle",
      iconColor: "#A5FEFF",
      backgroundColor: "rgba(165, 254, 255, 0.20)",
    },
    {
      key: "ticket-search", // nueva página de búsqueda
      label: "Consulta de tickets de soporte",
      icon: "pi pi-search",
      iconColor: "#00FCFF",
      backgroundColor: "rgba(0, 252, 255, 0.15)",
    },
  ];

  const itemsToShow = isGuestMode ? guestItems : SUPPORT_ITEMS;

  const handleBack = useCallback(() => {
    navigateBack("main");
  }, [navigateBack]);

  const handleItemClick = useCallback((key: string) => {
    navigateToItem(key as SupportItemKey);
  }, [navigateToItem]);

  return (
    <SupportPage>
      <SupportPage.Header>
        <SupportPage.Title 
          title="Soporte" 
          showBackButton={true}
          onBack={handleBack}
        />
      </SupportPage.Header>
      <SupportPage.Content>
        <SupportPage.SimpleList
          items={itemsToShow}
          onItemClick={handleItemClick}
        />
      </SupportPage.Content>
    </SupportPage>
  );
};

MainPage.displayName = "MainPage";

export default MainPage;
