import React from "react";
import styles from "../../ui/EventDetailPage.module.scss";

interface EventHeaderProps {
  children?: React.ReactNode;
}

export const EventHeader: React.FC<EventHeaderProps> = ({ children }) => {
  return <div className={styles.header}>{children}</div>;
};
