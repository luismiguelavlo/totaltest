"use client";

import { Button } from "primereact/button";
import React from "react";
import styles from "./SectionBar.module.scss";

interface SectionBarProps {
  showTitle?: boolean;
  showButtonBack?: boolean;
  showButtonRight?: boolean;
  showShoppingCart?: boolean;
  title?: string;
  style?: React.CSSProperties;
}

export const SectionBar = ({
  showTitle = true,
  showButtonBack = true,
  showButtonRight = true,
  showShoppingCart = true,
  title = "Método de pago",
  style,
}: SectionBarProps) => {
  return (
    <div className={styles.sectionBar} style={style}>
      {showButtonBack && (
        <div>
          <Button
            className={`p-button-secondary ${styles.customeButton}`}
            icon="pi pi-chevron-left"
          />
        </div>
      )}
      {showTitle && <p className={styles.title}>{title}</p>}
      {showShoppingCart && (
        <div className={styles.conteinerIcon}>
          <img
            className={styles.icon}
            src="/imgs/shopping-cart.svg"
            alt="logo"
          />
        </div>
      )}
      {showButtonRight && (
        <div>
          <Button
            className={`p-button-tertiary ${styles.customeButtonRight}`}
            label="Añadir"
            icon="pi pi-plus"
          />
        </div>
      )}
    </div>
  );
};
