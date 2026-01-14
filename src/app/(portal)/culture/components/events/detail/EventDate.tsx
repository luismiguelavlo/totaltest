import React from "react";
import styles from "../../ui/EventDetailPage.module.scss";
import { isEventExpired } from "../../../../../lib/utils";

interface EventDateProps {
  text: string;
}

export const EventDate: React.FC<EventDateProps> = ({ text }) => {
  const isExpired = isEventExpired(text);
  const displayText = isExpired ? 'Finalizado' : text;
  
  return (
    <div className={styles.eventDate}>
      <i className="pi pi-calendar-times" />
      <span className={isExpired ? styles.eventDateExpired : ''}>
        {displayText}
      </span>
    </div>
  );
};
