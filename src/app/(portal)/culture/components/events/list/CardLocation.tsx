import React from "react";
import styles from "../../ui/EventsPage.module.scss";

export const CardLocation: React.FC<{ text: string }> = ({ text }) => {
  return (
    <div className={styles.row}>
      <i className="pi pi-map-marker" />
      <span className={styles.location}>{text}</span>
    </div>
  );
};


