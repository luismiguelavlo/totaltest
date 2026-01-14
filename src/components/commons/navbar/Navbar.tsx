"use client";

import { Button } from "primereact/button";
import React from "react";
import { useRouter } from "next/navigation";
import styles from "./Navbar.module.scss";

interface NavbarProps {
  showTitle?: boolean;
  showButtonBack?: boolean;
  showButtonRight?: boolean;
  showMenu?: boolean;
  showCalendar?: boolean;
  showShoppingCart?: boolean;
  title?: string;
  showInfo?: boolean;
  showRefresh?: boolean;
  onBack?: () => void;
  onAdd?: () => void;
  addButtonRoute?: string;
  addButtonLabel?: string;
  onCartClick?: () => void;
  onCalendarClick?: () => void;
  onRefresh?: () => void;
}

export const Navbar = ({
  showTitle = true,
  showButtonBack = true,
  showButtonRight = true,
  showMenu = true,
  showCalendar = true,
  showShoppingCart = true,
  title = "Método de pago",
  showInfo = true,
  showRefresh = true,
  onBack,
  onAdd,
  addButtonRoute,
  addButtonLabel,
  onCartClick,
  onCalendarClick,
  onRefresh,
}: NavbarProps) => {
  const router = useRouter();

  const handleAddClick = () => {
    if (onAdd) {
      onAdd();
    } else if (addButtonRoute) {
      router.push(addButtonRoute);
    }
  };

  return (
    <div className={styles.navbar}>
      {showButtonBack && (
        <div>
          <Button
            className={`p-button-secondary ${styles.customeButton}`}
            icon="pi pi-chevron-left"
            onClick={onBack} 
          />
        </div>
      )}
      {showMenu && (
        <div className={styles.conteinerIcon}>
          <img className={styles.icon} src="/imgs/bars.svg" alt="logo" />
        </div>
      )}
      {showTitle && <p className={styles.title}>{title}</p>}
      {showShoppingCart && (
        <div className={styles.conteinerIcon}>
          {onCartClick ? (
            <button
              type="button"
              className={styles.iconButton}
              onClick={onCartClick}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onCartClick();
                }
              }}
              aria-label="Abrir carrito de compras"
              style={{ cursor: "pointer" }}
            >
              <img
                className={styles.icon}
                src="/imgs/shopping-cart.svg"
                alt="Carrito de compras"
                aria-hidden="true"
              />
            </button>
          ) : (
            <img
              className={styles.icon}
              src="/imgs/shopping-cart.svg"
              alt="Carrito de compras"
            />
          )}
        </div>
      )}
      {showCalendar && (
        <div className={styles.conteinerIcon}>
          {onCalendarClick ? (
            <button
              type="button"
              className={styles.iconButton}
              onClick={onCalendarClick}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onCalendarClick();
                }
              }}
              aria-label="Abrir calendario"
            >
              <img 
                className={styles.icon} 
                src="/imgs/calendar.svg" 
                alt="Calendario"
                aria-hidden="true"
              />
            </button>
          ) : (
            <img 
              className={styles.icon} 
              src="/imgs/calendar.svg" 
              alt="Calendario"
            />
          )}
        </div>
      )}
      {showButtonRight && (
        <div>
          <Button
            className={`p-button-secondary ${styles.customeButtonRight}`}
            label={addButtonLabel ?? "Añadir"}
            icon="pi pi-plus"
            onClick={handleAddClick}
          />
        </div>
      )}
      {showInfo && (
        <div className={styles.conteinerIcon}>
          <img className={styles.icon} src="/imgs/info-circle.svg" alt="logo" />
        </div>
      )}
      {showRefresh && (
        <div className={styles.conteinerIcon}>
          {onRefresh ? (
            <button
              type="button"
              className={styles.iconButton}
              onClick={onRefresh}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onRefresh();
                }
              }}
              aria-label="Nueva conversación"
            >
              <i 
                className={`pi pi-refresh ${styles.icon}`}
                aria-hidden="true"
              />
            </button>
          ) : (
            <i 
              className={`pi pi-refresh ${styles.icon}`}
            />
          )}
        </div>
      )}
    </div>
  );
};
