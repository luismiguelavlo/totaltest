"use client";

import React from "react";
import styles from "../../ui/EventsPage.module.scss";
import { IconButton } from "../../primitives/IconButton";

interface FilterProps {
  onClick?: () => void;
}

export const Filter: React.FC<FilterProps> = ({ onClick }) => {
  return (
    <IconButton 
      ariaLabel="Filtrar eventos" 
      onClick={onClick} 
      className={styles.filterButton} 
      icon="pi pi-filter-fill" 
    />
  );
};


