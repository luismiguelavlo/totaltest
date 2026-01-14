import { Button } from "primereact/button";
import React from "react";
import styles from "./PropertyHeader.module.scss";

interface Property {
  propertyName: string;
  image: string;
}

interface PropertyHeaderProps {
  property: Property;
  variant?: 'tramites' | 'lista';
  onOpenSettings?: (p: any) => void;
}

const PropertyHeader = ({ property, variant = 'tramites', onOpenSettings }: PropertyHeaderProps) => {
  return (
    <div className={styles.propertyContainer}>
      <img
        src={property.image}
        alt="property"
        className={styles.propertyImage}
      />
      <p className={styles.propertyName}>{property.propertyName}</p>
      {variant === 'tramites' ? (
        <Button
          className={`p-button-tertiary ${styles.customeButtonRight}`}
          label="Vigencias"
          icon="pi pi-chevron-right"
          iconPos="right"
        />
      ) : onOpenSettings ? (
        <div
          className={styles.settingsButton}
          role="button"
          tabIndex={0}
          aria-label="Ajustes"
          onClick={() => onOpenSettings?.(property)}
          onKeyDown={(e: React.KeyboardEvent<HTMLDivElement>) => {
            // Manejar Enter y Space para accesibilidad (WCAG 2.1)
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              e.stopPropagation();
              onOpenSettings?.(property);
            }
          }}
        >
          <i className={`pi pi-cog ${styles.settingsIcon}`} aria-hidden="true" />
        </div>
      ) : null}
    </div>
  );
};

export default PropertyHeader;
