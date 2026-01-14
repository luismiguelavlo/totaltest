import React from "react";

interface EventContentProps {
  children: React.ReactNode;
}

export const EventContent: React.FC<EventContentProps> = ({ children }) => {
  return (
    <div className="main-container">
      {children}
    </div>
  );
};
