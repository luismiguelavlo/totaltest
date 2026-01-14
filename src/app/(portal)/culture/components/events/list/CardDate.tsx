import React from "react";
import styles from "../../ui/EventsPage.module.scss";
import { isEventExpired } from "../../../../../lib/utils";

export const CardDate: React.FC<{ text: string }> = ({ text }) => {
  const isExpired = isEventExpired(text);
  const displayText = isExpired ? 'Finalizado' : text;
  
  return (
    <div className={styles.row}>
      <i className="pi pi-calendar-times" />
      <span className={`${styles.date} ${isExpired ? styles.dateExpired : ''}`}>
        {displayText}
      </span>
    </div>
  );
};


