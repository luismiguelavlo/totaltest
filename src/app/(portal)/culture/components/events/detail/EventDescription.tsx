import React from "react";
import styles from "../../ui/EventDetailPage.module.scss";

interface EventDescriptionProps {
  description: string;
  guest: string;
  presenter: string;
}

export const EventDescription: React.FC<EventDescriptionProps> = ({ 
  description, 
  guest, 
  presenter 
}) => {
  return (
    <div className={styles.eventDescription}>
      <p>{description}</p>
      <p>{guest}</p>
      <p>{presenter}</p>
    </div>
  );
};
