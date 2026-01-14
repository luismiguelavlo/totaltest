import React from "react";
import styles from "../../ui/EventsPage.module.scss";

export const CardTitle: React.FC<{ text: string }> = ({ text }) => {
  return <div className={styles.title}>{text}</div>;
};


