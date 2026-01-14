import React from "react";
import styles from "../../ui/EventDetailPage.module.scss";

interface EventImageProps {
  src: string;
  alt?: string;
}

export const EventImage: React.FC<EventImageProps> = ({ src, alt = "Imagen del evento" }) => {
  return (
    <img 
      className={styles.eventImage}
      src={src}
      alt={alt}
    />
  );
};
