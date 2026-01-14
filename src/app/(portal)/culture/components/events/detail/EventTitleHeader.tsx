"use client";

import React from "react";
import { Navbar } from "@/components/commons/navbar/Navbar";

interface EventTitleHeaderProps {
  text: string;
  showBackButton?: boolean;
  onBack?: () => void;
  className?: string;
}

export const EventTitleHeader: React.FC<EventTitleHeaderProps> = ({ 
  text, 
  showBackButton = false, 
  onBack,
  className = ""
}) => {
  return (
    <div className={className}>
      <Navbar
        showTitle={true}
        title={text}
        showButtonBack={showBackButton}
        showButtonRight={false}
        showMenu={false}
        showCalendar={false}
        showShoppingCart={false}
        showInfo={false}
        showRefresh={false}
        onBack={onBack}
      />
    </div>
  );
};
