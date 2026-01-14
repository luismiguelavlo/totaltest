import React from "react";
import { CardBase } from "../../primitives/CardBase";
import { MediaCover } from "../../primitives/MediaCover";
import { CardDate } from "./CardDate";
import styles from "../../ui/EventsPage.module.scss";

interface EventItemCard {
  id: string;
  title: string;
  location: string;
  dateLabel: string;
  imageSrc: string;
}

interface EventCardProps {
  item: EventItemCard;
  children?: React.ReactNode;
  onClick?: () => void;
}

/**
 * Server Component para EventCard.
 * Usa CardBase que maneja automáticamente el patrón Server/Client según si tiene onClick.
 */
export const EventCard: React.FC<EventCardProps> = ({ item, children, onClick }) => {
  return (
    <CardBase 
      ariaLabel={item.title} 
      className={styles.card}
      onClick={onClick}
    >
      {children ?? (
        <>
          <MediaCover src={item.imageSrc} className={styles.image} />
          <div className={styles.title}>{item.title}</div>
          <div className={styles.row}>
            <i className="pi pi-map-marker" />
            <span className={styles.location}>{item.location}</span>
          </div>
          <CardDate text={item.dateLabel} />
        </>
      )}
    </CardBase>
  );
};


