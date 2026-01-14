import React from "react";

interface PageHeaderProps {
  children: React.ReactNode;
  className?: string;
}

export const PageHeader: React.FC<PageHeaderProps> = ({ children, className = "" }) => {
  return <div className={className}>{children}</div>;
};


