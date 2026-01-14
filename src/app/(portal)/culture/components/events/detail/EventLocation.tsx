import React from "react";
import styles from "../../ui/EventDetailPage.module.scss";

interface EventLocationProps {
  text: string;
}

export const EventLocation: React.FC<EventLocationProps> = ({ text }) => {
  return (
    <div className={styles.eventLocation}>
      <i className="pi pi-map-marker" />
      <span>{text}</span>
    </div>
  );
};
