import React from "react";

interface HeaderTitleProps {
  text: string;
  className?: string;
}

export const HeaderTitle: React.FC<HeaderTitleProps> = ({ text, className = "" }) => {
  return <div className={className}>{text}</div>;
};


