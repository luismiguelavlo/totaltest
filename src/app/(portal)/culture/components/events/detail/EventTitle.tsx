import React from "react";
import styles from "../../ui/EventDetailPage.module.scss";

interface EventTitleProps {
  text: string;
  className?: string;
}

export const EventTitle: React.FC<EventTitleProps> = ({ 
  text, 
  className = ""
}) => {
  return (
    <h1 className={`${styles.eventTitle} ${className}`}>
      {text}
    </h1>
  );
};