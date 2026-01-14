import React from "react";
import { Grid } from "../../layout/Grid";
import styles from "../../ui/EventsPage.module.scss";

export const EventsGrid: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return <Grid className={styles.grid}>{children}</Grid>;
};


