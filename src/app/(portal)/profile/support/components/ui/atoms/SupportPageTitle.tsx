"use client";

import React from "react";
import { Navbar } from "@/components/commons/navbar/Navbar";

// ===== TYPES =====
interface SupportPageTitleProps {
  title: string;
  showBackButton?: boolean;
  onBack?: () => void;
  className?: string;
}

// ===== COMPONENT =====
const SupportPageTitle: React.FC<SupportPageTitleProps> = ({
  title,
  showBackButton = false,
  onBack,
  className = ""
}) => {
  return (
    <div className={className}>
      <Navbar
        showTitle={true}
        showButtonBack={showBackButton}
        showButtonRight={false}
        showMenu={false}
        showCalendar={false}
        showShoppingCart={false}
        showInfo={false}
        showRefresh={false}
        title={title}
        onBack={onBack}
      />
    </div>
  );
};

SupportPageTitle.displayName = "SupportPageTitle";

export default SupportPageTitle;
