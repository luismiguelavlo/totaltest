"use client";

import React, { useState, useCallback } from "react";
import { Navbar } from "@/components/commons/navbar/Navbar";
import { InputText } from "primereact/inputtext";
import styles from "./HistoryLayout.module.scss";

type HistoryLayoutProps = {
  title: string;
  subtitle: string;
  searchPlaceholder: string;
  onBack?: () => void;
  onSearchChange?: (searchValue: string) => void;
  children?: React.ReactNode;
};

export const HistoryLayout: React.FC<HistoryLayoutProps> = ({
  title,
  subtitle,
  searchPlaceholder,
  onBack,
  onSearchChange,
  children,
}) => {
  const [searchValue, setSearchValue] = useState("");

  const handleSearchChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchValue(value);
    if (onSearchChange) {
      onSearchChange(value);
    }
  }, [onSearchChange]);

  return (
    <div className={styles.container}>
      <Navbar
        showTitle
        showButtonBack
        showButtonRight={false}
        showShoppingCart={false}
        showMenu={false}
        showCalendar={false}
        showInfo={false}
        showRefresh={false}
        title={title}
        onBack={onBack}
      />

      <div className="main-container">
        <p className="subtitle">{subtitle}</p>
        <div className={styles.searchContainer}>
          <span className="p-input-icon-left">
            <i className="pi pi-search" />
            <InputText
              className={styles.searchInput}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
              value={searchValue}
              onChange={handleSearchChange}
            />
          </span>
        </div>

        <div className={styles.list}>{children}</div>
      </div>
    </div>
  );
};


