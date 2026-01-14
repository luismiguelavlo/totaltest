import React from "react";
import { MediaCover } from "../../primitives/MediaCover";
import styles from "../../ui/EventsPage.module.scss";

export const CardImage: React.FC<{ src: string }> = ({ src }) => {
  return <MediaCover src={src} className={styles.image} />;
};


