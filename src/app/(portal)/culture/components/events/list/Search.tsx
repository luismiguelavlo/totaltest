"use client";

import React from "react";
import styles from "../../ui/EventsPage.module.scss";
import { SearchBar } from "../../primitives/SearchBar";

interface SearchProps {
  value: string;
  onChange: (v: string) => void;
}

export const Search: React.FC<SearchProps> = ({ value, onChange }) => {
  return (
    <SearchBar
      value={value}
      onChange={onChange}
      wrapperClassName={styles.searchWrapper}
      inputClassName={styles.searchInput}
      iconClassName={styles.searchIcon}
    />
  );
};


