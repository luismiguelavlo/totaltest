import { Button } from "primereact/button";
import React from "react";
import styles from "./VehiclesHeader.module.scss";
import { VehicleType } from "@/app/(auth)/_components/shared/dialog-vehicles/Vehicles";

interface Vehicle {
  type: VehicleType;
  image: string;
  plate: string;
}

interface VehiclesHeaderProps {
  vehicle: Vehicle;
  variant?: 'tramites' | 'lista';
  onOpenSettings?: (v: any) => void;
  onVigenciasClick?: () => void;
}

const VehiclesHeader = ({ vehicle, variant = 'tramites', onOpenSettings, onVigenciasClick }: VehiclesHeaderProps) => {
  return (
    <div className={styles.vehicleContainer}>
      <div 
        className={styles.vehicleImage}
        style={{ 
          maskImage: `url(${vehicle.image})`,
          WebkitMaskImage: `url(${vehicle.image})`,
        } as React.CSSProperties}
        role="img"
        aria-label="Vehículo"
      />
      <p className={styles.vehiclePlate}>{vehicle.plate}</p>
      {variant === 'tramites' ? (
        <Button
          className={`p-button-tertiary ${styles.customeButtonRight}`}
          label="Vigencias"
          icon="pi pi-chevron-right"
          iconPos="right"
          onClick={onVigenciasClick}
          aria-label="Ir a vigencias vehiculares"
        />
      ) : onOpenSettings ? (
        <div
          className={styles.settingsButton}
          role="button"
          tabIndex={0}
          aria-label="Ajustes"
          onClick={() => onOpenSettings?.(vehicle)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onOpenSettings?.(vehicle);
            }
          }}
        >
          <i className={`pi pi-cog ${styles.settingsIcon}`} aria-hidden="true" />
        </div>
      ) : null}
    </div>
  );
};

export default VehiclesHeader;
