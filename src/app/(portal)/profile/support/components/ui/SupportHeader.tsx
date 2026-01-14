import React from "react";

// ===== TYPES =====
interface SupportHeaderProps {
  children: React.ReactNode;
  className?: string;
}

// ===== COMPONENT =====
const SupportHeader: React.FC<SupportHeaderProps> = ({
  children,
  className = ""
}) => {
  return (
    <div className={className}>
      {children}
    </div>
  );
};

SupportHeader.displayName = "SupportHeader";

export default SupportHeader;
