"use client";

import React from "react";
import { PageHeader } from "../../layout/PageHeader";
import { SearchBar } from "../../primitives/SearchBar";
import { Filter } from "./Filter";
import styles from "../../ui/EventsPage.module.scss";

interface EventsHeaderProps {
  filter: string;
  onFilterChange: (v: string) => void;
  onFilterClick?: () => void;
}

export const EventsHeader: React.FC<EventsHeaderProps> = ({ 
  filter, 
  onFilterChange, 
  onFilterClick 
}) => {
  return (
    <PageHeader className={styles.topBar}>
      <SearchBar
        value={filter}
        onChange={onFilterChange}
        wrapperClassName={styles.searchWrapper}
        inputClassName={styles.searchInput}
        iconClassName={styles.searchIcon}
      />
      <Filter 
        onClick={onFilterClick}
      />
    </PageHeader>
  );
};


