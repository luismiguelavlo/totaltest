import React from "react";
import styles from "./CardValidities.module.scss";
import VehiclesHeader from "../card-validities/vehicles-header/VehiclesHeader";
import Validities from "../card-validities/validities/Validities";
import PropertyHeader from "./property-header/PropertyHeader";

interface CardValiditiesProps {
  children: React.ReactNode;
  className?: string;
  variant?: "solid" | "ghost";
}

const CardValidities: React.FC<CardValiditiesProps> & {
  VehiclesHeader: typeof VehiclesHeader;
  Validities: typeof Validities;
  PropertyHeader: typeof PropertyHeader;
} = ({ children, className, variant = "ghost" }) => {
  const variantClass = `container--${variant}`;
  const containerClassName = `${styles.container} ${styles[variantClass]} ${className ?? ""}`;
  return <div className={containerClassName}>{children}</div>;
};

CardValidities.VehiclesHeader = VehiclesHeader;
CardValidities.PropertyHeader = PropertyHeader;
CardValidities.Validities = Validities;

export default CardValidities;
