import React from "react";
import styles from "../../ui/EventsPage.module.scss";

export const Controls: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return <div className={styles.topBar}>{children}</div>;
};


