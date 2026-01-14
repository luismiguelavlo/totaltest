"use client";

import React from "react";
import Image from "next/image";
import styles from "./NavigationButtons.module.scss";

interface NavigationButton {
  id: string;
  label: string;
  icon: string;
  iconType: "svg" | "png";
}

interface NavigationButtonsProps {
  selected: string;
  onSelect: (buttonId: string) => void;
}

const NavigationButtons: React.FC<NavigationButtonsProps> = ({
  selected,
  onSelect,
}) => {
  const buttons: NavigationButton[] = [
    {
      id: "tramites",
      label: "Trámites",
      icon: "/imgs/iconografia-total.svg",
      iconType: "svg"
    },
    {
      id: "vehicles",
      label: "Mis vehículos",
      icon: "/imgs/carnew.svg",
      iconType: "svg"
    },
    {
      id: "properties",
      label: "Mis propiedades",
      icon: "/imgs/housenew.svg",
      iconType: "svg"
    }
  ];

  const handleButtonClick = (buttonId: string) => {
    onSelect(buttonId);
  };

  // Helper: Obtener clase CSS del botón según su estado y tipo
  const getButtonClassName = (buttonId: string, isSelected: boolean): string => {
    if (!isSelected) {
      return '';
    }

    if (buttonId === 'vehicles') {
      return styles.selectedVehicles;
    }

    if (buttonId === 'properties') {
      return styles.selectedProperties;
    }

    return styles.selected;
  };

  // Helper: Obtener clase CSS del icono según su estado y tipo
  const getIconClassName = (buttonId: string, isSelected: boolean): string => {
    if (isSelected) {
      return styles.iconSelected;
    }

    if (buttonId === 'vehicles') {
      return styles.iconVehicles;
    }

    if (buttonId === 'properties') {
      return styles.iconProperties;
    }

    return styles.iconUnselected;
  };

  return (
    <div className={styles.navigationButtons}>
      {buttons.map((button) => {
        const isSelected = selected === button.id;
        const buttonClassName = getButtonClassName(button.id, isSelected);
        const iconClassName = getIconClassName(button.id, isSelected);
        
        return (
          <button
            key={button.id}
            className={`${styles.navigationButton} ${buttonClassName}`}
            data-button-id={button.id}
            onClick={() => handleButtonClick(button.id)}
          >
            <div className={styles.iconContainer}>
              <Image
                src={button.icon}
                alt={button.label}
                width={16}
                height={16}
                className={`${styles.icon} ${iconClassName}`}
              />
            </div>
            <span className={`${styles.label} ${
              isSelected ? styles.labelSelected : styles.labelUnselected
            }`}>
              {button.label}
            </span>
          </button>
        );
      })}
    </div>
  );
};

export default NavigationButtons;
