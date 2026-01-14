import React from "react";

// ===== TYPES =====
interface SupportContentProps {
  children: React.ReactNode;
  className?: string;
}

// ===== COMPONENT =====
const SupportContent: React.FC<SupportContentProps> = ({
  children,
  className = ""
}) => {
  return (
    <main className={`main-container ${className}`}>
      {children}
    </main>
  );
};

SupportContent.displayName = "SupportContent";

export default SupportContent;
